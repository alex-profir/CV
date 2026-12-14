---

description: "Task list for Files"
---

# Tasks: Files

**Input**: Design documents from `/specs/010-files-app/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/files-store.md](./contracts/files-store.md),
[contracts/files-app.md](./contracts/files-app.md), [contracts/terminal.md](./contracts/terminal.md),
[contracts/playground.md](./contracts/playground.md), [contracts/site.md](./contracts/site.md),
[quickstart.md](./quickstart.md), and the design in [design/](./design/): [wireframes.md](./design/wireframes.md),
[README.md](./design/README.md), the Penpot page **012 Files — Graphite** exported to `design/exports/` at
commit `dea6da0`, and the signed [review.md](./design/review.md) (approved 2026-12-09).

**Tests**: REQUIRED. The constitution (Principle III) maps every requirement to at least one automated
test. Each test task names the `010-files-app-FR-###` IDs it covers, and every FR in spec.md (FR-001 to
FR-072, 50 requirements) is covered by at least one test task (see Requirement Coverage at the end). A
test's name carries the full ID.

**Organization**: Tasks are grouped by user story. The shared rules (names, kinds), the store in memory,
the bundle and its loader, and the shell's `open(view, target)` are foundational, because every story
reads them. Keeping the files is in US2, the Terminal, programs and other tabs in US3, the Playground in
US4, and access and the site-check parts in US5. The amendments of 005, 006, 008 and 009 (FR-060 to
FR-063) have their own phase after the stories.

**Test locations** (a refinement of plan.md's Requirement Traceability table):

- `packages/web/test/files/unit/`: no browser, Vitest's `fast` project once T001 adds it, so CI runs them.
  `amendments.test.ts` is here too: it reads Markdown and needs no browser.
- `packages/web/test/files/*.test.ts`: real browser against the built site, the `slow` project.
- `packages/web/test/terminal/` and `packages/web/test/playground/`: the Terminal's and the Playground's
  tests, fast ones in their existing `engine/`, `shell/`, `program/unit/` and `unit/` folders.
- `tools/site-check/test/`: the site check's parts.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1 to US5)
- Exact file paths are in each description
- Test tasks name the full IDs they cover, e.g. "covers 010-files-app-FR-033"
- Abbreviations: `files/` means `packages/web/src/apps/files/`; `src/files/` means
  `packages/web/src/files/`; `terminal/` means `packages/web/src/apps/terminal/`; `playground/` means
  `packages/web/src/apps/playground/`; `test/files/` means `packages/web/test/files/`

## Not in this feature

As the spec's Assumptions set: moving and copying in Files, drag and drop, a trash, upload and download;
search in Files; previews beyond text and editor features beyond plain text (highlighting, find and
replace, indenting with Tab); a spec's full text in the Terminal's file system; keeping the Terminal's
history, output or variables, or windows, between visits; imports between the visitor's files in the
Playground and more than one open file there; changing the site's own files in any app; sharing files
with other people or devices. Don't widen this.

## Rules for every task

- Run `nvm use` first (Node 26).
- The `os` script has **7,154 bytes gzipped left** at `f43190b` (`OS_BUDGET` 154,378; research R1). Only
  the store, its keeping, the names and kinds rules, Files' declaration, icon and loader, the Terminal's
  sync and `open` effects, the Playground's open file, title and menu items, the CV app's target and their
  words go in it. Everything Files shows is in its bundle; the Playground's dialogs are in the picker
  bundle. If the build's check fails, move the Playground's file logic into the picker bundle first.
  Raising `OS_BUDGET` is the owner's call: mark the task `BLOCKED:` instead.
- Nothing of Files, the picker or the spec text loads before it is first used (FR-006). The store reads no
  storage before its first `get()`.
- All visible words come from `design/wireframes.md`'s Site text table and contracts/files-app.md's
  Announcements, verbatim, as T104 updates them. Files hasn't shipped, so Constitution II's small
  adjustments don't apply yet: a word, key label or state the signed design doesn't hold goes into the
  design and its signed `review.md` before the code (T104), never only into the code. contracts/files-app.md's
  wording rule applies only once Files has shipped. A gap found after T104 marks the task `BLOCKED:` and
  goes through the same update.
- No literal design values: colors and sizes come from the tokens (T002) and the shell's existing ones.
- Browser storage, the clock and other tabs are the only things a fast test fakes. Never mock the store,
  the names or kinds rules, or the Terminal's file system.
- No AI or Claude attribution in commits or the pull request (CLAUDE.md).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Where the fast tests run, the design's tokens and the words

- [X] T001 [P] Add `packages/web/test/files/unit` to `FAST_TEST_GLOBS` in `tools/traceability/src/files.ts`, after `packages/web/test/terminal/program/unit`, and update any test in `tools/traceability/test/` that lists those globs. CI runs only the `fast` project and the site check, so without this the store's tests would never run on a pull request.
- [X] T002 [P] Add the design's proposed tokens (research R19) to `packages/tokens/penpot/tokens.json` by hand in Penpot's form, verbatim from `design/README.md`'s Proposed tokens table: `color.base.teal` `#14b8a6` (the one new base color); `color.icon.files-top` `{color.base.mint}`, `color.icon.files-bottom` `{color.base.teal}`, `color.icon.files-glyph` `{color.base.night}`; `size.files.window-width` 880px, `size.files.window-height` 580px, `size.files.row` 32px, `size.files.row-touch` 44px, `size.files.list` 320px, `size.files.dialog` 400px, `size.files.pick-dialog` 520px, `size.files.space-bar` 96px. Regenerate the output with `npm run token-output`, and confirm `npm run token-check` exits 0. Update `packages/tokens/test/` if a test counts tokens.
  Done: named as the existing tokens are (`color.icon-files.top`, `.bottom`, `.glyph` beside `color.icon-playground.*`; `size.files-window-width` and the rest beside `size.playground-window-width`), as the README's "names that follow the existing ones" asks. Files' margin and offset reuse `size.terminal-window-margin` (40) and `size.playground-window-offset` (64), as the Playground's do.
- [X] T003 [P] Add this feature's words. To `packages/web/src/site-text.ts` (the `os` script): `os.views.files` "Files"; Files' menu items New Folder, New File, Rename, Delete, Up, Home, Reset my files…; the Playground's Open…, Save, Save As… and the title's ` · Unsaved changes`; the loader's failure words as T104's design sets them.
  Done, except the loader's failure words and the phone's code-file line, which wait for T104's sign-off. The Playground's FR-054 notices reuse the Site text table's "File gone" and "File changed" rows, so those two are in `site-text.ts` as `files.fileGone` and `files.fileChanged`. To a new `files/files-text.ts` (the bundles only): every other row of `design/wireframes.md`'s Site text table and every row of contracts/files-app.md's Announcements, verbatim. Update `packages/web/test/shell/site-text.test.ts` and `packages/web/test/site-text.test.ts` if they list the words.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The design gate, Files' window in os-core, the shared rules, the store in memory, the bundle and its loader, and `open` with a target

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 Confirm the design gate: `specs/010-files-app/design/` has `wireframes.md`, `README.md`, the Penpot exports (20 `desktop-*-1440.png`, the phone exports at 375, 320 and landscape 812, 35 in all) and a `review.md` signed 2026-12-09 naming commit `dea6da0`. The Penpot link is still missing, which the interim provision on local mockups allows for a design in Penpot ("only its Penpot link may be added later"). No task that creates or changes UI starts before this. Record the result here.
  Result 2026-12-09: the gate holds. `design/` has `wireframes.md`, `README.md`, 35 exports (20 desktop, 15 phone) and `review.md` signed 2026-12-09 naming `dea6da0`; the Penpot page is reachable through the MCP plugin (file `b035a999-a5cc-811a-8009-11e33aed4b39`), its link still to be added by the owner.
- [X] T104 Bring the approved design in line with the spec and this plan before any UI task that shows these states (Constitution II: until a feature ships, a change to its approved design updates the PNGs and `review.md` before the code). In the Penpot page **012 Files — Graphite** and `design/wireframes.md`: **D16** and **P12**, the menu's keys as research R13 sets them (Rename `F2`, Delete `Delete`, the Up key; no key on New Folder, since D16's `Option+Shift+N` is the shell's next-window shortcut, FR-007), and the Accessibility notes' "`F2` or Enter … renames" to `F2` only, since Enter opens (FR-035); **P08** and the Site text table's "Code file on a phone" line to name both `node` and `ts-node`, as FR-012 asks (US4 scenario 6's `ts-node` is still named); a new desktop state and its phone form in P10 for **the folder shown was deleted elsewhere** (the spec's edge case: Files goes to the nearest folder above and says so), with its Site text row; and a new state for **Files' bundle failed to load** (the loader's words and Try again, contracts/files-app.md The bundle), with its Site text row. Re-export `desktop-16-files-menu-1440.png`, `phone-08-code-file-375.png`, `phone-12-actions-375.png` and the new states' exports to `design/exports/`, and update `design/review.md` with the new exports' commit and date for the owner's sign-off. Until the owner signs, T015's failure state, T029's and T040's key labels, T061's folder notice, T068's and T074's phone line and T082 stay `BLOCKED:`. Record the signed commit here.
  Done in Penpot and `design/` at `384d6c9`: D16's New Folder key removed (the board already showed Rename `F2`, Delete `Delete`, Up `Cmd+↑`), P08's line names `node` and `ts-node`, new D21/P13 (folder gone) and D22/P14 (Files couldn't load), the Site text rows added, the seven exports written and `review.md`'s "Design update (T104)" section opened for sign-off.
  Signed by the owner 2026-12-09 in `4a7e46a` (`review.md` "Design update (T104)", exports at `384d6c9`), so T015's failure state, T029's and T040's key labels, T061's folder notice, T068's and T074's phone line and T082 may go into the code.
- [X] T005 [P] Extend `packages/os-core/test/reducer.test.ts`, covers 010-files-app-FR-001: opening `files` on desktop places one 880 × 580 window with its right edge 40 px inside the area's right edge and its top 64 px below the top of the window in front, centered with no window open, fitted to the area as the Playground's is; opening it again brings the same window to the front; on mobile it opens full screen. Add `files` to `packages/os-core/test/apps.test.ts` if it lists the views.
- [X] T006 Add `'files'` to `ViewId` in `packages/os-core/src/types.ts`, `filesWidth`, `filesHeight`, `filesMargin` and `filesOffset` to os-core's `Metrics`, and Files' placement to `packages/os-core/src/reducer.ts` and `geometry.ts` as the Playground's is placed; build the metrics from T002's tokens in `packages/web/src/os/metrics.ts`. Make T005 pass.
- [X] T007 [P] Write `test/files/unit/names.test.ts`, covers 010-files-app-FR-002, 010-files-app-FR-027, 010-files-app-FR-030 and 010-files-app-FR-033 (research R8, data-model.md Names): the refusals in their order, `empty`, `dots` (`.`, `..`), `slash` (`/`, and NUL with the same refusal), `long` (256 UTF-16 code units refused, 255 allowed, an astral character counting 2), `taken` (a visitor's entry matched exactly, so `Notes` beside `notes` is allowed; a site entry matched folded, so `Work` and `wórk` beside `work` are refused); new names `untitled`, `untitled folder`, then `untitled-2`, `untitled folder-2`, the first free; order: the site's entries in the tree's order, then the visitor's in code unit order (`B` before `a`); the FR-027 suffix `talks` → `talks-2`, `talks.md` → `talks-2.md`, `.env` → `.env-2`, `a.b.c` → `a.b-2.c`, skipping a taken `-2` to `-3`.
- [X] T008 Write `src/files/names.ts` to research R8: `refuse(name, visitorNames, siteNames)`, `newName(kind, taken)`, `order(siteEntries, visitorEntries)` and `suffixed(name, taken)`, using the Terminal's own `folded` from `terminal/engine/` so the rule can't drift from 006 FR-045. No imports from React or the shell. Make T007 pass.
- [X] T009 [P] Write `test/files/unit/kinds.test.ts`, covers 010-files-app-FR-010, 010-files-app-FR-011, 010-files-app-FR-012 and 010-files-app-FR-013, every row of data-model.md's File kind and Open target: any folder is `folder` and opens Files at it; `cv.json` is `cv` and opens the CV app with no section; `about`, `contact`, `skills`, `languages`, `interests` open the CV app at their section's `id`; the second file of `work` opens at `work` index 1; each file in `specs` is `spec`; `x.ts`, `.mts`, `.cts`, `.js`, `.mjs`, `.cjs` are `code`, opening the Playground with the path on desktop and Files' preview on a phone; `readme`, `x.json`, `x.TS` and a visitor's `notes.txt` are `text` and open in the preview.
- [X] T010 Write `src/files/kinds.ts` to research R9 and R11: `kindOf(path, siteTree)` and `openTarget(path, siteTree, shell)` returning data-model.md's `OpenTarget`. Pure, importing only types, so the shell worker and both bundles can import it. Make T009 pass.
- [X] T011 [P] Write `test/files/unit/store.test.ts`, covers 010-files-app-FR-023, 010-files-app-FR-024, 010-files-app-FR-026, 010-files-app-FR-031, 010-files-app-FR-032 and 010-files-app-FR-034, against contracts/files-store.md with no storage: `makeFolder`, `makeFile`, `write`, `rename`, `remove` each change everything or nothing, bump `version`, set `last` with the right `source`, `set`, `removed` and `moved`, and tell every subscriber once before returning; `get()` returns a new object after each change; `list(folder)` is in the Terminal's order; renaming a folder moves every entry under it and records each move; removing a folder removes all it holds; a change inside a site folder or on a site name is refused `protected`; a missing parent `missing`; a write that takes the visitor's bytes plus the `/tmp` bytes the caller reports past 1,048,576 is refused `full` and changes nothing, and exactly 1,048,576 is allowed; UTF-8 counts `é` as 2 bytes; `reset()` removes every entry and returns one `reset` change; `apply(change, 'terminal')` lands as given.
- [X] T012 Write `src/files/store.ts` to contracts/files-store.md and data-model.md's Shared files and Change, in memory, outside React, read with `useSyncExternalStore`; names checked by `names.ts`, site names passed in by the caller. Leave one seam where keeping (T038) and other tabs (T059) plug in; `keeping` stays `'kept'` until then. Make T011 pass.
- [X] T013 [P] Extend `packages/web/test/build.test.ts`, covers 010-files-app-FR-006 (contracts/site.md): the build emits one `assets/files-<hash>.js` and one `assets/files-<hash>.css`; the bundle has no `import` and doesn't hold React's own code (no `react.transitional.element`); both are in the service worker's precache list; `#os` carries `data-files` and `data-files-style` with their addresses; there is still one `os` file, within `OS_BUDGET`, that doesn't import the bundle statically; the `assets` worker count is told the bundle's name.
- [X] T014 Build Files' bundle (research R1): write `files/host-react.ts`, the shim of live bindings for `react` and `react/jsx-runtime`, and a stub `files/bundle.tsx` whose `mount(host)` fills the shim and returns `{ Files, controller }`; in `packages/web/scripts/build-site.ts` build it as one ES module file with its style sheet, `react` and `react/jsx-runtime` resolved to the shim in this build only, add the checks of contracts/site.md (one file, no import, no React code), tell the worker count its name, and add `data-files` and `data-files-style` to `#os` in `packages/web/src/pages/ShellPage.tsx`, read as `data-program` is. Make T013 pass.
- [X] T015 Write `files/loader.tsx` (contracts/files-app.md The bundle): on first render it imports the address in `data-files`, adds the `<link>` in `data-files-style` and waits for it, calls `mount` once per page with `FilesHost` (the `os` script's React and JSX runtime, the store, the shell's announcer, `open`, `tmpBytes` returning 0 until T057, `specText` fetching `data-spec-text` once, and `mac`), and renders `Files`. A failed import shows T104's failure state, with its words and Try again; the rest of the shell is untouched.
  Done except the failure state: a failed import leaves Files' empty root and is tried again at the next open.
  Failure state done after T104's sign-off: D22's line and Try again, styled from the `os` sheet (`files-icon.css`) since Files' own sheet may be missing too; `test/files/first-load.test.ts` covers it in both shells.
- [X] T016 Make the shell's `open` take a target (research R11): `AppOs.open(view, target?)` in `packages/web/src/apps/index.ts` with `view: 'cv' | 'playground' | 'about' | 'files'` and data-model.md's `OpenTarget`, the Terminal's effect `{ kind: 'open', view, target? }`, and `packages/web/src/os/Os.tsx` passing the target to the app it opens or brings to the front. Every existing caller keeps working without a target; `packages/web/test/shell/apps.test.tsx` and the Terminal's open tests still pass.
  Done through `packages/web/src/apps/targets.ts`: `open(view, target)` leaves the target there for the app and shows the app rather than its specs; the Terminal's effect and session carry it.

**Checkpoint**: The rules, the store and the bundle's plumbing exist; Files is not yet in the dock.

---

## Phase 3: User Story 1 - Browse the CV and the specs as files (Priority: P1) 🎯 MVP

**Goal**: Files opens from the dock and the home screen at `~`, lists what `ls` lists, opens folders, opens CV files in the CV app at their entry, and shows `readme` and a spec's full text read only.

**Independent Test**: at 1440 px and 375 px, open Files, confirm the home folder lists the same entries in the same order as `ls ~`, open each folder, open one file of each kind and confirm it opens where this spec sets (quickstart steps 1 to 3).

### Tests for User Story 1 (REQUIRED) ⚠️

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T017 [P] [US1] Write `test/files/unit/listing.test.ts`, covers 010-files-app-FR-002 and 010-files-app-FR-005: for every folder of `buildFileSystem` built from the fixture CV and spec list, with visitor entries added to a store, Files' `listFolder` gives exactly the names and order the Terminal's `TerminalFs` lists there (site entries first, then the visitor's); and changing one employer's name in the fixture CV changes Files' entry name with no other edit.
- [X] T018 [P] [US1] Write `test/files/app.test.ts`, covers 010-files-app-FR-001: the dock and the home screen show the CV app, the Terminal, the Playground, then Files; activating Files on desktop opens one window at `~` with focus in the list; activating it again brings the same window to the front; minimize and close work as for every app; on a phone it opens full screen and its close returns to the home screen.
- [X] T019 [P] [US1] Write `test/files/browse.test.ts`, covers 010-files-app-FR-002, 010-files-app-FR-003, 010-files-app-FR-004 and 010-files-app-FR-010, in both shells: the names at `~` and `~/work` equal the Terminal's `ls ~` and `ls ~/work` output, in order; folders show the folder glyph and a trailing slash; each row shows its kind in words, and every site entry "Read only" in words; Enter on `work` opens it and the place reads `~/work` with a path button per level; Up returns to `~` with `work` selected; Home goes to `~` from `~/specs`; at `~` Up is disabled and nothing above home is reachable.
- [X] T020 [P] [US1] Write `test/files/open.test.ts`, covers 010-files-app-FR-011, in both shells: an employer's file in `work` opens the CV app with that entry in view, its heading focused and announced; `about` opens it at the basics; `cv.json` at its start; with the CV window already open, it comes to the front at the entry.
- [X] T021 [P] [US1] Write `test/files/preview.test.ts`, covers 010-files-app-FR-013 and 010-files-app-FR-014: `readme`'s preview text equals the Terminal's `cat readme` output, is selectable and has no editor; `specs/010-files-app` shows a heading equal to what `cat specs/010-files-app` prints (number, name, status, active count, repository link), then text equal to `specs/010-files-app/spec.md` byte for byte, with its `<!--` comments shown as text, not markup; after one online visit, with the network off, the same spec shows the same.
- [X] T022 [P] [US1] Extend `packages/web/test/build.test.ts`, covers 010-files-app-FR-014: the build writes one `assets/specs-<hash>.json` whose value for each spec in the spec list equals that spec's `spec.md`, it is precached, and `#os` names it in `data-spec-text`; building with a fixture spec list whose spec has empty text fails with a message naming the spec.
- [X] T023 [P] [US1] Write `test/files/first-load.test.ts`, covers 010-files-app-FR-006, at 1440 and 375 px: loading the site root requests nothing matching `files-`, `picker-` or `specs-` (resource timing) and reads no `cv-files:` key from storage; opening Files then requests its bundle and style sheet once; opening a spec's file requests `specs-` once in the visit.

### Implementation for User Story 1

- [X] T024 [US1] Read each spec's text in the same pass as the list in `packages/web/scripts/spec-list.ts`, and in `packages/web/scripts/build-site.ts` write `assets/specs-<hash>.json` (`{ "<folder>": "<spec.md text>" }`), fail when a listed spec's text is empty or unreadable, and add `data-spec-text` to `#os` in `packages/web/src/pages/ShellPage.tsx` (research R10). Make T022 pass.
  Done: `readSpecs` reads the list and the texts in one pass; the build checks the texts before anything else and writes `assets/specs-<hash>.json`.
- [X] T025 [US1] Declare Files in `files/app.tsx` to contracts/files-app.md (both shells, `needsNetwork: false`, `Content: FilesLoader`, `focusOnOpen` on the list, menu items Up and Home for now), draw `files/FilesIcon.tsx` from the design (a folder with a tab in `color.icon.files-glyph` on a `color.icon.files-top` to `color.icon.files-bottom` tile, the shell's corners), and make `APPS` in `packages/web/src/apps/index.ts` `[cvApp, terminalApp, playgroundApp, filesApp]`.
- [X] T026 [P] [US1] Give the CV app a target (research R11) in a new `packages/web/src/apps/cv/target.ts` and `CvApp.tsx`: on open with `{ section, index }` scroll that section, or its entry by index among the section's entries, into view, focus its heading with `tabindex="-1"` added only while focused, and announce it through the shell's announcer; with no section, the start.
- [X] T027 [P] [US1] Write `files/listing.ts` (in the bundle): `listFolder(folder, siteTree, store)` returns rows `{ name, path, kind, readOnly, size?, time? }`, the site's entries from `buildFileSystem` (built from the CV document and site data the shell passes, and the spec list from `virtual:cv-spec-list`) and then `store.list(folder)`, ordered by `names.ts`; size and time only for the visitor's entries. Make T017 pass.
- [X] T028 [US1] Write `files/view.ts`, Files' view state of data-model.md (`folder`, `selected`, `preview` for now), one per page outside React so minimizing, Show specs and a shell switch keep it, with `open`, `up` (selecting the folder left), `home` and `select`.
- [X] T029 [US1] Build `files/Files.tsx`, `files/Place.tsx`, `files/List.tsx`, `files/StatusBar.tsx` and `files/files.css` to D01, D02, P02 and P03, with tokens only: the 44 px toolbar with Up and the place's path buttons, the list as a `listbox` of `option`s with glyph, name, kind and "Read only" in words (the visitor's rows after a hairline), Enter opening an entry, the status bar's item count; below 640 px wide, and on a phone, one view at a time with Back. `data-req` on Files' root, the list, each row's kind and read-only text and the place, per contracts/files-app.md. Make T019 pass.
  Done except the Up key's label beside its menu item, which waits for T104's sign-off. A `breakpoint.files-split` token (640, the wireframes' Narrow window) was added for the one-view layout.
  Up's label done after T104's sign-off (`Cmd+↑` on a Mac, `Alt+↑` elsewhere); `test/files/manage.test.ts` checks D16's keys.
- [X] T030 [US1] Build `files/Preview.tsx` read only: a header with the name, kind and "Read only"; a site text file's text from the Terminal's block builders and `blockText`, in a `<pre>` as text; a spec's heading as `cat` shows it, with its repository link, then the text from `host.specText()` in the read-only code surface. `data-req` on the preview and the spec's heading and text. Make T021 pass.
- [X] T031 [US1] Open entries through `kinds.ts`: a folder in Files, a `cv` file by `host.open('cv', target)`, every other file in the preview (code files on desktop wait for US4). Make T020 pass.
- [X] T032 [US1] Make T018 and T023 pass on the built site: Files in the dock and on the home screen, the bundle requested only on first open, and nothing of Files' at first load.

**Checkpoint**: The MVP. A visitor can browse the CV and the specs as files in both shells.

---

## Phase 4: User Story 2 - Make, edit, rename and delete my own files, and keep them (Priority: P2)

**Goal**: New Folder, New File, rename, delete, a plain editor with Save, the space meter, Reset my files, and the files kept in the browser across visits, with the notices for storage that can't keep or can't be read.

**Independent Test**: create a folder and a file in it, type text and save, rename the file, delete another, reload and confirm all is as left; then reset and confirm only the site's files remain (quickstart steps 4, 7 and 10).

### Tests for User Story 2 (REQUIRED) ⚠️

- [X] T033 [P] [US2] Write `test/files/unit/keep.test.ts` with a fake `Storage`, covers 010-files-app-FR-020, 010-files-app-FR-022, 010-files-app-FR-026, 010-files-app-FR-027 and 010-files-app-FR-028 (research R4, data-model.md Kept entry and the `keeping` transitions): nothing is read before the first `get()`; each change writes only its entries' keys, `cv-files:<path>` holding `{ "format": 1, "kind", "time", "text"?, "binary"? }`, and a folder's rename or delete rewrites or removes each key under it; a new store over the same storage reads them back equal; a `setItem` that throws mid-change puts back the keys already written, sets `keeping` to `'memory'`, keeps the change in memory and writes nothing more; a `getItem` that throws gives `'memory'`; a value that doesn't parse, has `format` 2 or a key outside `/home/guest` gives `'unreadable'`, an empty store, and no writes until `reset()`, which removes every `cv-files:` key and gives `'kept'`; at first read a kept `~/Work` folder with a file in it moves with its file to `~/Work-2` and `cv-files-renamed` holds the move until `seenRenamed()`.
- [X] T034 [P] [US2] Write `test/files/manage.test.ts`, covers 010-files-app-FR-004, 010-files-app-FR-026, 010-files-app-FR-030, 010-files-app-FR-031, 010-files-app-FR-032, 010-files-app-FR-033 and 010-files-app-FR-034, in both shells: New Folder makes `untitled folder`, selected, its name field open with the name selected; typing `notes` and Enter lists `notes/` after the site's entries; New File makes `untitled`, then `untitled-2`; a visitor's file shows its size and time; rename applies at once; each refused name shows its site text under the field and keeps the typed name; deleting a folder holding a file and a folder with a file asks "Delete `notes`? `notes` holds 3 items. …" and removes all of it; Reset my files asks with the counts of folders and files made, and afterwards only site entries are listed and `localStorage['cv-playground']` is unchanged; a site entry offers no Rename, Delete or editing, New Folder and New File are disabled in `work`, and looking for them shows "`work` is part of the site and can't be changed."
- [X] T035 [P] [US2] Write `test/files/edit.test.ts`, covers 010-files-app-FR-015, 010-files-app-FR-016 and 010-files-app-FR-023: New File opens empty in the editor; typing shows "● Unsaved changes" in words; Save and `Cmd+S` on a Mac (`Ctrl+S` elsewhere) write the text, show "Saved `[name]`." and announce it; Tab moves focus out of the editor; a save that would pass 1 MB shows D10's text, keeps the editor's text and leaves the file as it was; with unsaved text, opening another entry, Up, Home, closing the preview and closing Files' window each ask D09's question, and Save, Don't save and Cancel each do what they say; a reload shows the saved text only.
- [X] T036 [P] [US2] Write `test/files/keeping.test.ts`, covers 010-files-app-FR-020, 010-files-app-FR-022, 010-files-app-FR-027 and 010-files-app-FR-028: files made in Files are there after a reload and in a new page of the same browser context; with `setItem` made to throw by an init script, making a file works, and D13's notice shows in Files only, never over the CV app or the shell; a kept `~/Work` folder seeded in storage is listed as `Work-2`, D14 shows once and not at the next open; an unparseable `cv-files:` key gives D15 with Reset my files and the site's entries listed, and the CV app, the Terminal and the Playground still open and work.
- [X] T037 [P] [US2] Write `test/files/requests.test.ts`, covers 010-files-app-FR-021, in both shells: with request logging, make a folder and a file with distinctive names and text, save, rename, delete, reset and reload; no request's address, headers or body holds any of those names or text.

### Implementation for User Story 2

- [X] T038 [US2] Write `src/files/keep.ts` to research R4 and data-model.md's `keeping` transitions, and plug it into the store's seam: first read at the first `get()` with FR-027's moves (`names.suffixed`) and `cv-files-renamed`, writes per change whole or rolled back, `'memory'` and `'unreadable'`, and `reset()` removing every `cv-files:` key. Make T033 pass.
  Done: `keep.ts`'s `createKeeper(pageStorage)` is plugged into `page.ts`; `Keeper.load(site)` takes the store's site names for FR-027's moves. Writes set new keys first and remove old ones after, so a quota failure is undone by removals.
- [X] T039 [US2] Let an app hold its close (contracts/files-app.md): `onClose` in the `App` type of `packages/web/src/apps/index.ts` may return `'wait'`, and `packages/web/src/os/Os.tsx` and both shells' close paths close the window once the app answers. Every other app's close is unchanged; update `packages/web/test/shell/` tests that type `onClose`.
  Done as a separate field, `beforeClose?: (close) => 'wait' | undefined` on `App`, asked in `Os.tsx`'s `act` before the closing animation, so every other app's `onClose` keeps its timing; Files' `app.tsx` declares it through the controller's `canClose`. A phone's Home doesn't close an app (its view state, and the draft, stay), so only the desktop's close asks.
- [X] T040 [US2] Build New Folder, New File, Rename and Delete in `files/Files.tsx`, `files/List.tsx` and `files/view.ts` (`naming`): the toolbar's New Folder and New File, the inline name field with the whole name selected and the refusal's words under it (D05, D06, P06), F2 and Delete in the menu through the bundle's `controller`; for site entries, the actions disabled with FR-034's message. `data-req` on New Folder and New File, Rename and the name field, Delete, and the read-only message.
  Done except the F2 and Delete key labels beside the menu items (and binding those keys, T082): the toolbar's tools are `aria-disabled` in a site folder, so a click still says FR-034's message; the menu's items are disabled there. The toolbar's `⋯` (D01) opens the same Actions menu as the phone's (T044).
  The F2 and Delete labels done after T104's sign-off; binding the keys stays with T082.
- [X] T041 [US2] Build `files/Dialogs.tsx`: delete (D07, the count of everything inside), Reset my files (D08, P09, folders and files counted) and the unsaved question (D09, P11), each a `role="dialog"` inside Files' window with the scrim over Files only, focus on the safe button, Escape for it, focus returned after. Add Reset my files… to the menu, calling `store.reset()`. `data-req` on Reset my files and the delete dialog.
- [X] T042 [US2] Build `files/Editor.tsx` to research R12: a `textarea` (JetBrains Mono, `spellcheck="false"`, `autocapitalize="off"`, `wrap="soft"`, Tab not caught), Save as a button and `Cmd+S`/`Ctrl+S` while focus is in the preview, `Saved` or `● Unsaved changes`, D10 on `full`, the draft only in Files' view state, the unsaved question before every move held in `pending`, and Files' `onClose` returning `'wait'` while it asks. `data-req` on the editor and Save. Make T035 pass.
- [X] T043 [US2] Build `files/Notice.tsx` (one line under the toolbar, glyph, colored edge, words, action and dismiss; one at a time) for D10, D13, D14 (calling `seenRenamed()` once shown) and D15 (with Reset my files), and the space meter in `files/StatusBar.tsx`: "`[x]` of 1 MB used", KB with no decimals and B under 1 KB, a 96 × 6 px bar, amber from 90%, rose when full. `data-req` on each notice and the meter. Make T036 pass.
- [X] T044 [US2] Build `files/Actions.tsx` for the phone (P12): an Actions menu button whose items are New Folder, New File, Rename, Delete and Reset my files…, 44 px rows, and the phone's views of D05 to D09 (P05 to P09, P11). `data-req="010-files-app-FR-037"` on it.
- [X] T045 [US2] Make T034 and T037 pass on the built site.
  Done: `test/files/{manage,edit,keeping,requests}.test.ts` pass with the rest of `test/files` (59 tests). D15's Reset my files asks D08's question first (FR-026). The space reads `1 MB of 1 MB used` once its kilobytes round to 1,024 (D10).

**Checkpoint**: Files is a working file manager in both shells, and its files outlast the page.

---

## Phase 5: User Story 3 - The Terminal and Files share one set of files (Priority: P3)

**Goal**: The Terminal, the vim view and programs work on the store; Files follows every change in the page and in other tabs; `open` takes paths; the open file in Files' preview follows changes, renames and deletions.

**Independent Test**: with Files and the Terminal both open, make, change, rename and delete files in each and confirm the other shows each change; close and reopen the Terminal and confirm the files remain; run `open` with a folder path and a file path (quickstart steps 4 and 5).

### Tests for User Story 3 (REQUIRED) ⚠️

- [X] T046 [P] [US3] Write `test/files/unit/sync.test.ts` with a fake shell worker client, covers 010-files-app-FR-024, 010-files-app-FR-026 and 010-files-app-FR-040 (research R6): the session sends `files` before `run`, `complete`, `write` and a program when the store's `version` differs from the one the worker last had, and not when it doesn't; an answer's `files` is compared with the `base`, and only the differences under home reach the store as one `terminal` change; a file Files saved while a line ran keeps Files' text, and the line's own new file lands beside it; closing the Terminal leaves the store as it is and empties the session's `/tmp`; a restarted worker gets `restore` with the store's home and the session's `/tmp`; Reset my files sends `files` with nothing and `emptyTmp: true`, keeps the output, history and variables, and moves a working folder that no longer exists to home.
- [X] T047 [P] [US3] Extend `packages/web/test/terminal/shell/fs.test.ts`, covers 010-files-app-FR-040 (contracts/terminal.md Worker messages): `files` replaces the visitor's entries under home and keeps `/tmp` unless `emptyTmp`, answering `ready`; each entry's time is set from `times`, and `ls -l` shows it; `result`, `wrote` and `applied` carry `files.times`.
- [X] T048 [P] [US3] Extend `packages/web/test/terminal/program/unit/fs.test.ts`, covers 010-files-app-FR-024 and 010-files-app-FR-040 (research R7): a `files` message from the page is applied before the program's next file call returns; the runtime's changes, with `time`, ride with each output batch; the end carries what no batch carried; after `close`, its changes under home are kept and those under `/tmp` are not; a reset sent while it runs leaves it working on the emptied files, keeping nothing it wrote before.
- [X] T049 [P] [US3] Extend `test/files/unit/store.test.ts`, covers 010-files-app-FR-025 (research R5): a `storage` event for a `cv-files:` key with a new value replaces that entry as a `tab` change, a removed key removes it, a null key empties the store, other keys are ignored, and subscribers are told once per event; two events for the same path leave the store with the later one.
- [X] T050 [P] [US3] Extend `packages/web/test/terminal/shell/site-commands.test.ts` and `packages/web/test/terminal/shell/complete.test.ts`, covers 010-files-app-FR-041, every row of contracts/terminal.md's `open` table: `open files` gives `{ view: 'files', target: home }`; in `~/work`, `open .` gives Files at `~/work`; `open ./about` the CV app at the basics; `open about` About this site; `open ~/notes/todo.txt` Files' preview; a missing path 006 FR-048's reply naming it, then the names `open` accepts; `open /tmp` and `open /etc` the names only; Tab after `open ` offers the app names and paths.
- [X] T051 [P] [US3] Write `packages/web/test/terminal/open-path.test.ts`, covers 010-files-app-FR-041, on the built site in both shells and the pocket terminal: `open files`, `open .` from `~/work`, `open ./about` and `open about` each open what the table says, with Files or the CV app coming to the front.
- [X] T052 [P] [US3] Write `packages/web/test/terminal/shared-files.test.ts`, covers 010-files-app-FR-020, 010-files-app-FR-024, 010-files-app-FR-031 and 010-files-app-FR-040: with Files open beside the Terminal, `echo hi > hello.txt` is listed in Files without a refresh; a file made and saved in Files shows in `ls` and `cat`; renaming it in Files and `cat greeting.txt` shows `hi`; `mkdir`, `mv`, `rm` and vim's `:w` each show in Files; a `node` program writing a file in a loop shows it in Files while it still runs; closing and reopening the Terminal keeps home's files and empties `/tmp`, output and history; a reload empties `/tmp`; Reset my files with the Terminal in a visitor's folder leaves `ls ~` with site entries only and the prompt at `~`.
- [X] T053 [P] [US3] Extend `test/files/edit.test.ts`, covers 010-files-app-FR-017: a file open with no unsaved changes takes the text `echo` writes in the Terminal; with unsaved changes it keeps the draft and shows D12, whose "Show their version" asks D09's question and then shows the Terminal's text; `mv` renames the preview with it; `rm` keeps the draft, unsaved with no file, with D11, and Save then asks for a name and a folder, refusing a taken name and a site folder; Reset my files with a file open does the same as `rm`; Files showing a folder that `rm -r` deletes moves to the nearest folder above that exists and says so.
- [X] T054 [P] [US3] Write `test/files/tabs.test.ts`, covers 010-files-app-FR-025: two pages in one browser context; making, renaming, deleting and saving in one shows in the other's open Files within 2 seconds; both saving the same file leaves both with the later text; the other page's Terminal `cat` shows it at its next run.
- [X] T055 [P] [US3] Write `tools/site-check/test/files.test.ts`, covers 010-files-app-FR-072: the part `files` passes on the real build and does FR-072's round trip (a file made in Files, text typed and saved, listed by `ls` and shown by `cat`; a file made in the Terminal, listed and shown in Files; both kept after a reload; both gone after a reset); as in `tools/site-check/test/program.test.ts`, a broken copy of the site makes each step fail with a message saying what failed.

### Implementation for User Story 3

- [X] T056 [US3] Add `times` to `VisitorFiles` and the `files` message to `terminal/shell/protocol.ts`, handle it in `terminal/shell/worker.ts` and `terminal/shell/fs.ts` (entry times, `ls -l`), and carry `times` in `result`, `wrote` and `applied` (contracts/terminal.md). Make T047 pass.
- [X] T057 [US3] Put the Terminal on the store in `terminal/session.ts` and `terminal/shell-client.ts` (research R6): the `base` and the last synced `version`, `files` before each request when they differ, the base comparison applying one `terminal` change through `store.apply`, `restore` from the store, close no longer clearing the store, the session's `/tmp` emptied on close, Reset my files sending `files` with `emptyTmp`, and `tmpBytes()` for Files' host (replacing T015's 0). Make T046 pass.
  Done: `terminal/files-sync.ts` (the store's home for the worker, an answer's change against the base with moves, the site's names from the worker's `ready`); the client's `sync`, `setRestore` and `site`; the session links the store when a ready worker first needs it, sends `files` before `run`, `complete` and `write`, treats every new worker as unsynced, and handles Reset my files (moving a gone working folder home). Files' host and the store take the session's `tmpBytes`. `ready` now carries `site` (contracts/terminal.md). The `os` script is 153,707 bytes (671 left).
  Overturned by FR-061, for T090's superseded marks: `test/terminal/state.test.ts` "closing and opening again keeps none of them" and `test/terminal/shell.test.ts` "US3 scenario 10, the visitor's folder, gone after closing" (both shells), each updated with a comment naming 010.
- [X] T058 [US3] Join programs to the store in `terminal/program/messages.ts`, `terminal/program/host.ts`, `terminal/program/changes.ts` and `terminal/program/runtime/files.ts` (research R7): `files` from the page, the runtime's changes with each output batch and `time` on file changes, the session syncing the shell worker from the store at the end instead of 009's whole-list `apply`, a closed program's home changes kept. Make T048 pass.
  Done: the host sends the changes since the last batch with each output batch (a change alone starts the 100 ms window) and the end what none carried; `ProgramHandle.files` forwards the store's changes, which the runtime's `take` applies without sending them back; written files carry `time`. The session applies home's changes to the store as they come, even when the Terminal closes (not when the page goes), and sends only `/tmp`'s with `apply` at the end.
  Overturned by FR-063, for T092's superseded marks: `test/terminal/program/unit/session.test.ts` FR-030's changes now under `/tmp`, and its "reset closes the host" test's comment; `test/terminal/program/unit/fs.test.ts`'s two message tests now expect `time`.
- [X] T059 [US3] Add other tabs to the store (research R5) through its seam: listen to `storage` for `cv-files:` keys and `null`, apply values as `tab` changes. Make T049 pass.
  Done: `tabsListener(target, storageOf)` in `src/files/keep.ts`, plugged in by `page.ts`; events from another storage area and unreadable values are left. T054 (the browser test) is still to write.
- [X] T060 [US3] Take paths in `open` (research R11, contracts/terminal.md): `terminal/engine/commands.ts`, `terminal/shell/site-commands.ts` and `terminal/shell/complete.ts`, resolving in the worker against its `TerminalFs` from the working folder and using `kinds.ts` for the target; app names win; `packages/web/src/os/Os.tsx` opens Files at a folder or with a file in its preview. Make T050 and T051 pass.
  Done: the engine's `open files`; `open <path>` resolved in the worker (`site-commands.ts`, `openPath`) through `kinds.ts`'s `openTarget`; a missing path gets `open: <path>: No such file or directory` and the names; `open`'s reply lists `files` too ("open takes cv, playground, about or files."); Tab after `open` adds the apps' names. `Os.tsx` needed nothing: T016's targets already reach Files.
  Overturned by FR-041, for T090's superseded marks: `test/terminal/shell/site-commands.test.ts` "open settings replies listing…" and `test/terminal/engine/commands.test.ts` "open with another name lists…", updated with a comment naming 010.
- [X] T061 [US3] Make Files follow the store: the list follows every change; a folder shown that is gone moves Files to the nearest folder above and says so in T104's notice, with its words in `files/files-text.ts`; the preview follows `last` (data-model.md Preview transitions: takes new text when saved, `changed` with D12 and "Show their version" when unsaved, a rename's new path, `gone` with D11); build `files/SaveAs.tsx`, the name-and-folder dialog Save opens for a gone file, refusing names (FR-033) and site folders (FR-034), shared with the picker in US4. `data-req` on the changed and gone notices. Make T053 pass.
  Done: `files/follow.ts` (`followStore` from `mount`): the folder shown follows its move or goes to the nearest folder above with D21's notice; the preview takes saved text, keeps a draft with D12 (Show their version asks D09 first), follows a rename, and turns gone with D11. `files/SaveAs.tsx` refuses names and site folders under the field. Files' own Reset my files now keeps an open visitor's file as gone, as `rm` does (FR-017 names Reset), instead of closing the preview.
- [X] T062 [US3] Add the part `files` to the site check: `PARTS` in `tools/site-check/src/report.ts` (after `program`), `tools/site-check/src/check.ts`, a new `tools/site-check/src/parts/files.ts` doing FR-072's round trip in the desktop shell, and the expected list in `tools/site-check/test/cli.test.ts`. Keep it short: it counts toward `tools/site-check/test/performance.test.ts`'s budgets. Make T055 pass.
  Done: `tools/site-check/src/parts/files.ts`, one variant `desktop/files-round-trip/1440px` (about 4 s): made and saved in Files, then `ls` and `cat`; made by `echo`, then listed and shown in Files; both after a reload; after Reset my files, `ls` and a reload list neither. Each problem names its step. T055's four broken copies (store → Terminal, Terminal → store, nothing kept, a reset that keeps) each fail with their step's line.
- [X] T063 [US3] Make T052 and T054 pass on the built site.
  Done: both pass. T054 found that another tab's rename arrives as values (the new key set, then the old one removed), so the open file went gone instead of following: `files/follow.ts` now takes a tab's removed file as moved to a file that tab just made with the same text (same name first, else the only one), within 1 s. The store still applies values only (R5).

**Checkpoint**: One set of files across Files, the Terminal, vim, programs and tabs.

---

## Phase 6: User Story 4 - Save and open code in the Playground (Priority: P4)

**Goal**: The Playground's Open, Save and Save As, its title with the file and the unsaved mark, its kept open file, the unsaved question, and code files from Files opening in it on desktop and read only on a phone.

**Independent Test**: at 1440 px, Save As `fizzbuzz.ts`, change it, save again, open it from Files, run it with `ts-node` and confirm each step shows the same text (quickstart step 6).

### Tests for User Story 4 (REQUIRED) ⚠️

- [X] T064 [P] [US4] Extend `packages/web/test/playground/unit/kept.test.ts`, covers 010-files-app-FR-053 and 010-files-app-FR-056 (contracts/playground.md Kept code): the record `{ "format": 1, "code", "options", "file"? }` keeps the open file's path; a record without `file` reads as 008's; a kept file that exists gives its path with `saved` its text, unsaved when `code` differs; a kept file that is gone gives no file, the code kept, unsaved, with FR-054's deleted message; a shared link and Reset leave `file` out.
  Done with the picker mounted in `test/helpers/picker.ts` (the real store and session, an editor that holds text): the record, a kept file that exists or is gone, and close for a shared link and Reset.
- [X] T065 [P] [US4] Extend `packages/web/test/playground/unit/session.test.ts`, covers 010-files-app-FR-052, 010-files-app-FR-054 and 010-files-app-FR-055: Save writes the open file and clears unsaved; with no file or a read-only one it asks for Save As; a store change to the open file replaces the text when saved and keeps it with the changed message when unsaved; a rename follows the new path; a deletion gives no file, unsaved, with the deleted message; Open, an example, a shared link and Reset each ask the question first when unsaved.
  Done the same way: Save, Save As with no file or a read-only one and its refusals, the store's changes, a rename, a deletion, and the question's three answers before Open. An example, a shared link and Reset asking first are covered in the real Playground by T067, as they go through the `os` script's `asks`.
- [X] T066 [P] [US4] Extend `packages/web/test/playground/unit/keys.test.ts`, covers 010-files-app-FR-050: the Playground's list of keys holds Open `Cmd+O`/`Ctrl+O`, Save `Cmd+S`/`Ctrl+S` and Save As `Shift+Cmd+S`/`Ctrl+Shift+S`, and no shell shortcut is taken.
  Done: the three rows as VS Code has them; 008's own test of this file already checks every row of the list against the shell's shortcuts, the new rows included.
- [X] T067 [P] [US4] Write `packages/web/test/playground/files.test.ts`, covers 010-files-app-FR-050, 010-files-app-FR-051, 010-files-app-FR-052, 010-files-app-FR-053, 010-files-app-FR-054, 010-files-app-FR-055, 010-files-app-FR-056 and 010-files-app-FR-057, at 1440 px: the menu holds Open…, Save and Save As… before Examples, with their keys, disabled until the engine is ready; Save As `fizzbuzz.ts` in `~` writes the editor's text, the title reads `~/fizzbuzz.ts`, and Files and `ls` list it; typing shows ` · Unsaved changes`, Save clears it; a reload keeps the file and the unsaved text, still marked; Open lists only code files and folders, site folders with a lock, and loads a file; Save As refuses a taken name's replacement until confirmed, a refused name and a site folder; `mv` and `rm` in the Terminal are followed and said; the D20 question shows before Open, an example, a shared link and Reset; a shared link opens with no file; Reset closes the file without writing it; `import './other'` of another saved file isn't resolved; `ts-node fizzbuzz.ts` prints what the saved text prints.
  Done except one case: `test/playground/files.test.ts` (6 tests) covers the menu and its keys, Save As, the title, Save, the reload, Files, `ls` and `ts-node`, Open, the refusals, `mv` and `rm`, the D20 question before Open, an example and a shared link, Reset, and `import` (008's packages error).
  Done 2026-12-10: the replace question (D23, signed at `6123335`) is tested: Cancel and Escape go back to the name, Replace writes there.
- [X] T068 [P] [US4] Extend `test/files/open.test.ts`, covers 010-files-app-FR-012 and 010-files-app-FR-013: on desktop, a visitor's `.ts` and `.mjs` file opened in Files opens the Playground, or brings it to the front, holding it, with the D20 question first when the Playground is unsaved; on a phone the same file shows in Files' preview read only, with no editor, and T104's line, which names the Playground on a desktop and both `node` and `ts-node` in the Terminal (FR-012).
  Done in `test/files/open.test.ts`: on a desktop `fizz.ts` opens the Playground holding it, and `buzz.mjs` sent there while it is unsaved asks D20 first; on a phone the preview shows `Read only here`, P08's line and no editor.
- [X] T069 [P] [US4] Extend `packages/web/test/build.test.ts`, covers 010-files-app-FR-006 and 010-files-app-FR-051: the build emits one `assets/picker-<hash>.js` and its style sheet, with no import and no React code, precached, named in `#os`'s `data-picker` and `data-picker-style`, and the worker count is told its name.

### Implementation for User Story 4

- [X] T070 [US4] Build the picker bundle (research R2): `files/picker.tsx` with the same `mount` and host, returning `{ Open, SaveAs }`, built in `packages/web/scripts/build-site.ts` with T014's shim and checks, and `data-picker` and `data-picker-style` in `packages/web/src/pages/ShellPage.tsx`; the loader serves both bundles. Make T069 pass.
  Done: `files/picker.tsx` built as `picker-<hash>.js` and `.css` with Files' shim and checks, named in `data-picker` and `data-picker-style`; `files/loader.tsx`'s `loadBundle` serves both bundles through one `import()`. Its `mount` returns the Playground's handle (`run`, `ask`, `openPath`, `start`, `close`, `changed`) as well as `Open` and `SaveAs`. To make room, the specs' text is fetched by Files' bundle itself (`files/site.ts`), not lent by the `os` script (contracts/files-app.md updated).
- [X] T071 [US4] Build the Open dialog (D19: the place, folders and code files only, site folders with a lock, Open and Cancel) in a new `files/Open.tsx`, and fit T061's `files/SaveAs.tsx` to D18 for the Playground (520 px, a name field starting at `untitled.ts`, the question before replacing a file). Both compiled into the picker bundle.
  Done except the question before replacing a file: Open (D19) in `files/Open.tsx`, Save As fitted for the Playground (520 px from `size.files-pick-dialog`, `untitled.ts`, focus back to the editor), both in the picker bundle. A taken name is refused with FR-033's words for now.
  Done 2026-12-10: D23's question (signed at `6123335`) over Save As in the Playground; Files' own Save As for a gone file keeps refusing a taken name.
- [X] T072 [US4] Give the Playground an open file (research R14) in `playground/session.ts` and `playground/kept.ts`: `file: { path, saved, readOnly } | null` and `fileNotice`, `file` in the kept record, the reload rules of contracts/playground.md, and the store's changes followed. Make T064 and T065 pass.
  Done: the session holds `file`, the window's `title` and the picker's dialog, all set by the picker; FR-054's notice is the Playground's own message (`fileGone`, `fileChanged`) rather than a separate `fileNotice`. The kept record carries `file`. Decision on first load: the picker loads when the Playground's engine is ready only if the kept record has a `file`, that is after the visitor used Open or Save As in an earlier visit, and never for a shared link. The site root's first load requests no `picker-` file (contracts/site.md); 008's `requests.test.ts` and `first-load.test.ts` pass. The `os` script is 154,309 bytes gzipped without the CV's text, 69 under `OS_BUDGET`.
- [X] T073 [US4] Add Open…, Save and Save As… to the Playground's menu before Examples in `playground/app.tsx`, `playground/controller.ts` and `playground/keys.ts`, bound in the editor and the window and added to its list of keys; the title `~/fizzbuzz.ts` and ` · Unsaved changes` in the window's title (`WindowTitle`); the D20 question before Open, an example, a shared link, Reset or a file opened from elsewhere replaces unsaved text; Open and Save As load the picker. `data-req` on the menu items, dialogs and title per contracts/files-app.md. Make T066 pass.
  Done: the three items after Stop and before Examples, with their keys, `data-req` and disabled until the engine is ready; the keys bound on the Playground's section, so they work in the editor and the window, and listed in the list of keys; `FileTitle` as `WindowTitle`; `asks` before an example, a shared link and Reset, and the picker's own D20 before Open and a file from elsewhere. They aren't editor commands, so the palette doesn't list them (008 FR-085 as amended: it lists what the editor offers it); 008's `keys.test.ts` says so and loads the picker before pressing every key, and `window.test.ts` lists the new items.
- [X] T074 [US4] Open code files in their place: `host.open('playground', { path })` from Files and the Terminal brings the Playground to the front and runs its Open path; on a phone Files' preview shows a code file read only with its line (`data-req="010-files-app-FR-012"`). Make T067 and T068 pass.
  Done: Files' `openRow` sends a desktop code file to the Playground with `host.open('playground', { path })`, as the Terminal's `open` already does; the Playground takes the target and opens the file once its editor is ready. On a phone the preview shows a visitor's code file read only with P08's line (`data-req="010-files-app-FR-012"`). A fix found by 008's keys test: Open with nothing to choose puts focus on Cancel.
- [X] T075 [US4] Run research R13's probe: add `packages/web/test/playground/files.test.ts`'s key cases to `tools/local-verify/src/engines.js` and run `npm run test:engines`. A key Firefox or WebKit keeps from the page gets a row in 008's "browser" list and another key, picked by 008 FR-084's rule and shown in the list. Record the result here.
  Result 2026-12-10: no browser keeps Open, Save or Save As from the page. `test/playground/files.test.ts`'s `010-files-app-FR-050` cases (the keys from the editor) run in `tools/local-verify/src/engines.js` after each engine's suite, and pass in Chromium, Firefox and WebKit; 008's `keys.test.ts`, also in the run, presses every listed key, the three new ones included, on a faked Mac and Windows and on Linux. `npm run test:engines`: Firefox 126/126 and the key cases 2/2; WebKit 125/126 and 2/2, the one failure 008's `limits.test.ts` "fetch of data: without end: keys answer within SC-005's 100 ms" at 107 ms, which passes alone in WebKit (4/4) and doesn't touch this feature; the timing run 2/2. No row added to 008's browser list. The probe ran headless on macOS; Firefox's Ctrl+Shift+S screenshot key on Windows and Linux is among T101's manual checks.

**Checkpoint**: Code saved in the Playground runs in the Terminal and opens from Files.

---

## Phase 7: User Story 5 - Use Files with a keyboard, a screen reader or touch, offline (Priority: P5)

**Goal**: Every action by keyboard, by touch and with a screen reader, at 320 px and 200% text, with reduced motion and forced colors, and offline; the site check's parts with Files' states.

**Independent Test**: every action of Stories 1 and 2 with the keyboard alone at 1440 px and touch alone at 375 px; after one online visit, Story 1 and Story 2's actions with the network off (quickstart steps 8 and 9).

### Tests for User Story 5 (REQUIRED) ⚠️

- [X] T076 [P] [US5] Write `test/files/keyboard.test.ts`, covers 010-files-app-FR-007 and 010-files-app-FR-035: every shell shortcut of 005 FR-025 to FR-028 still works with focus in Files' list, name field, editor and each dialog; research R13's keys each do what its table says (Up, Down, Home, End; Enter; F2; Delete, and `Cmd+Backspace` on a Mac; Backspace and `Alt+Up`, `Cmd+Up` on a Mac; Enter and Escape in the name field; `Cmd+S`/`Ctrl+S` in the preview; Escape in dialogs); New Folder, New File, Home and Reset my files are reachable by Tab and the menu; every focused element shows a visible focus indicator; Tab leaves the editor.
  Done: `test/files/keyboard.test.ts` (5 tests): Alt+Shift+M and Alt+Shift+D from the list, the name field, the editor and a dialog; the moves, Enter, Backspace and Cmd+Up/Alt+Up; F2, Enter, Escape; Delete and Cmd+Backspace; Cmd+S/Ctrl+S; Tab out of the editor; New Folder and New File by Shift+Tab, Home and Reset my files in the menu; the focus ring on the list, a tool, the editor and a dialog's safe button.
- [X] T077 [P] [US5] Write `test/files/screen-reader.test.ts`, covers 010-files-app-FR-036: the list is a `listbox` with `aria-activedescendant` and one Tab stop; each option's accessible name holds its name, kind and "read only" where it is; opening `work` announces "`~/work`, `[n]` items"; making, renaming, deleting, saving and resetting announce contracts/files-app.md's words; the editor exposes saved or unsaved; after a rename focus is on the renamed entry, after a delete on the next entry, or the one before when it was last.
  Done: `test/files/screen-reader.test.ts` (3 tests).
- [X] T078 [P] [US5] Write `test/files/mobile.test.ts`, covers 010-files-app-FR-037, at 375 × 812 with touch only: every action of Stories 1 and 2 is done with taps through the list, Back and Actions; every control and row is at least 44 × 44 CSS px; no action needs a swipe, long press or drag.
  Done: `test/files/mobile.test.ts`: every action by taps at 375 × 812, with no target under 44 × 44 in the list, the preview, Actions, the name field and a dialog.
- [X] T079 [P] [US5] Write `test/files/layout.test.ts`, covers 010-files-app-FR-038: at 320 px wide and at 200% text size the page has no horizontal scroll in the list, the preview, the editor and each dialog; a 255-character name wraps or is shortened, with its full name in the option's accessible name and `title`; a folder of 500 entries scrolls inside Files, never the page, with no long task over 50 ms; with reduced motion, no element of Files has a running animation or transition; a desktop window narrower than 640 px shows the preview in place of the list with Back.
  Done: `test/files/layout.test.ts` (6 tests): 320 px and 200% text, the 255-character name, 500 entries with no long task, reduced motion, a 620 px desktop window.
- [X] T080 [P] [US5] Extend `tools/site-check/test/offline.test.ts`, covers 010-files-app-FR-070: the `offline` part, after one online visit with the network then off, opens Files in each shell, a folder, a CV file and a spec's file with its full text, and creates, edits and saves, renames and deletes a visitor's file; a broken copy without the spec text fails with a message.
  Done: `/ mobile/files/375px` and `/ desktop/files/1440px` in 005 FR-059's lists (pass on the real build, error when the shell isn't stored), and a broken copy whose worker doesn't store `specs-*.json` fails only Files' spec step in both shells, naming the spec.
- [X] T081 [P] [US5] Extend `tools/site-check/test/shell-states.test.ts` and `tools/site-check/test/lighthouse.test.ts`, covers 010-files-app-FR-071: the `accessibility` and `keyboard` parts measure Files' states (home, a folder, the preview, the editor, each dialog) at phone and desktop widths; the `lighthouse` part adds, on each profile, a snapshot run with Files open through `lighthouse`'s `snapshot` API, scoring 90 or more in Accessibility, Best Practices and SEO, and a timespan run (`startTimespan`/`endTimespan`) around opening Files and a folder, a spec and a text file, whose performance audits (Total Blocking Time, Cumulative Layout Shift, Interaction to Next Paint) all pass. A snapshot gives no Performance score, so SC-008's Performance score stays the root's navigation runs (plan.md Performance Goals); a broken copy that adds a long task on opening Files fails the timespan with a message.
  Done: `test/shell-states.test.ts` lists Files' states (9 desktop, 10 phone with Actions) and checks what each shows; 005 FR-056's accessibility and Playground tests pass with them; `test/keyboard.test.ts` breaks focus after closing the preview and fails step 8 in both shells; `test/lighthouse.test.ts` passes both profiles on the real build, every audit measured, and a 1 s long task on opening Files fails Total Blocking Time on each profile.

### Implementation for User Story 5

- [X] T082 [US5] Bind research R13's keys in `files/List.tsx`, `files/Editor.tsx` and `files/Dialogs.tsx`, each only while focus is in its element, none an `Alt+Shift` letter; the menu shows F2, Delete and the Up key beside their items. Make T076 pass.
  Done: the list binds F2, Delete, Backspace, Cmd+Backspace on a Mac, and Cmd+Up on a Mac or Alt+Up elsewhere; the name field, the preview's Save and the dialogs' Escape were already bound; the menu already showed the keys.
- [X] T083 [US5] Finish access to research R16 in `files/List.tsx` and `files/Files.tsx`: option text with name, kind and read only, the announcements through `host.announce`, focus after rename and delete. Make T077 pass.
  Done: already built (option names, announcements, focus after rename and delete); T077 passes with no change.
- [X] T084 [US5] Make every phone target 44 × 44 with `size.files.row-touch` in `files/files.css`, and every action reachable by taps through `files/Actions.tsx`. Make T078 pass.
  Done: the notice's dismiss button and the name field get `size.files.row-touch` on a phone, the two targets T078 found under 44 px.
- [X] T085 [US5] Finish the layout in `files/files.css`: names wrap or shorten with `title` and full accessible names, the list scrolls inside Files, nothing animates with reduced motion, and with forced colors rows, the selection band and the space bar fall back to system colors with borders. Make T079 pass.
  Done: T079 passes. Found with T076's focus check: the shell's `#os :focus-visible` outranks Files' own rules, so the list's and the editor's rings sat outside them and the window's edge clipped them, and rows scrolled over the list's own outline. The list's ring is now an overlay in a gutter around it (`.files-list-box`, `.files-list-ring`), the editor's in a 2 px margin. Forced colors: the rows, the selection band and the space bar have their system-color rules (`files.css`), and the rings are outlines the browser recolors; no test here checks them, so that waits on T098's `modes` part and T101's Edge check.
- [X] T086 [US5] Add Files' FR-070 steps to `tools/site-check/src/parts/offline.ts` in each shell. Make T080 pass.
  Done: `filesOffline` in `src/parts/offline.ts`, after the root's visit: Files, `~/specs` and the first spec's full text against the built `specs-*.json`, a visitor's file made, typed, saved, renamed and deleted (list and `cv-files:` keys), and a CV file, `~/skills`, opening the CV app at its section.
- [X] T087 [US5] Add Files' states to `tools/site-check/src/shell-states.ts` for the `accessibility` and `keyboard` parts, and the snapshot and timespan runs with Files to `tools/site-check/src/parts/lighthouse.ts` through `lighthouse`'s user-flow API and the `puppeteer-core` it installs. Check `tools/site-check/test/performance.test.ts`'s budgets still hold. Make T081 pass.
  Done: Files' states in `src/shell-states.ts` for `accessibility`, `keyboard` and the inspector's `elements` sweep; Files' keyboard flow (`<shell>/files-keyboard/<w>px`); the `lighthouse` part's `<profile>/files-snapshot` and `<profile>/files-timespan` from one user flow per run (Lighthouse's `startFlow` and its own `puppeteer-core`, no new dependency), medians of three. The sweep found Files' and the picker's IDs missing from their views: the bundles load by URL, so `scripts/requirements/carried.ts` now counts `bundle.tsx` as Files' content and `picker.tsx` as the Playground's, and IDs passed through props and tables (`req`, a conditional) are written as literal `data-req` so the reader sees them. `performance.test.ts`'s budgets hold: the whole site check on the real repository passes, 18 of 18 parts, inside 1,020,000 ms (the file's five tests took 642 s, the first run alone under 11 min). Its FR-058 test and `cli.test.ts`'s seeded report and variant pattern still counted 17 parts and only the files part's round trip; updated for the `files` part (T052) and Files' variants.

**Checkpoint**: All stories work by keyboard, touch, screen reader and offline.

---

## Phase 8: The amendments of 005, 006, 008 and 009

**Purpose**: FR-060 to FR-063's records in the older specs (Constitution XI) and their test

- [X] T088 [P] Write `test/files/unit/amendments.test.ts`, modeled on `packages/web/test/shell/amendment.test.ts`, covers 010-files-app-FR-060, 010-files-app-FR-061, 010-files-app-FR-062 and 010-files-app-FR-063: each amended spec has a Clarifications session naming 010-files-app, and each amended item carries an `Amended` mark naming 010 with the words it had before: 005's assumption "Nothing is remembered between visits", now FR-060's words; 006's FR-014, FR-021, FR-022, FR-073, its **Visitor's file** entity, its assumptions "Nothing is remembered between visits" and "File system", and its out-of-scope lines "A file system shared with other apps, or a Files app" and "keeping the visitor's files after the Terminal closes"; 008's FR-019, FR-080, its assumption "What the Playground remembers" and its out-of-scope line "A shared file system and saving code as files (Files)"; 009's assumption "The Terminal's files last for the visit, as they do today".
  Done: `test/files/unit/amendments.test.ts`, one describe per amended spec (FR-060 to FR-063), each asserting the new words and the `Amended 2026-12-10 (010-files-app): it said "…"` marks; 5 tests, which failed before the amendments and pass after.
- [X] T089 [P] Record FR-060 in `specs/005-os-shell/spec.md`, as Principle XI sets: a dated Clarifications session naming 010-files-app, the assumption's new words with `Amended` and its old words, and the approval beside `Status`. Mark any task of `specs/005-os-shell/tasks.md` it overturns as superseded.
  Done: 005's Clarifications session 2026-12-10, the `**Amended**` line, and the assumption's new words with its old ones. No 005 task depended on nothing being remembered.
- [X] T090 [P] Record FR-061 in `specs/006-terminal/spec.md` the same way, for each item T088 lists, and update `specs/006-terminal/research.md` and `specs/006-terminal/contracts/shell-worker.md` where they say the visitor's files last only while the Terminal is open or `open` takes only names; mark overturned tasks in `specs/006-terminal/tasks.md` superseded.
  Done: FR-014, FR-021, FR-022, FR-073, the Visitor's file entity, both assumptions and both out-of-scope lines, plus User Story 3 scenario 10 and the edge case "A new visit", which said the same; `research.md` (R5, R28), `contracts/shell-worker.md` (`reset`, `files`), `contracts/commands.md` (`open` takes a path) and `data-model.md`. Superseded in part: T167 and T177. Left: FR-008's `open <name>` help row and `shell-text.ts`'s help line still name only cv, playground and about (see the handoff).
- [X] T091 [P] Record FR-062 in `specs/008-typescript-playground/spec.md` the same way, and update `specs/008-typescript-playground/contracts/shell.md` and its data-model's Kept code for `file`; mark overturned tasks superseded.
  Done: FR-019, FR-080, the assumption and the out-of-scope line; `contracts/shell.md`'s menu row and `data-model.md`'s Kept code gain the file. Superseded in part: T126.
- [X] T092 [P] Record FR-063 in `specs/009-terminal-node/spec.md` the same way, and note in `specs/009-terminal-node/research.md` that R10's correction ("a program ended by `close` applies nothing") is overturned by 010's research R7. Make T088 pass.
  Done: the assumption "Writing code", the Clarifications section (new), R10's note in `research.md` and in `plan.md`'s Corrections, and a note in `contracts/program.md`. Superseded in part: T056 and T072.
- [X] T093 Update `docs/vision.md`: "What the site remembers" now says the visitor's files are kept, as 010 sets, and the planned order marks Files as shipped (spec Assumptions).
  Done: "What the site remembers" and the planned order (the Playground and Files shipped).

---

## Phase 9: Polish & Constitution Verification

**Purpose**: Traceability, the budgets, the audits, the full verification, the owner's manual checks and the single PR

- [X] T094 [P] Write `test/files/data-req.test.tsx`, modeled on `packages/web/test/terminal/data-req.test.tsx`, covers 010-files-app-FR-001, 010-files-app-FR-002, 010-files-app-FR-003, 010-files-app-FR-004, 010-files-app-FR-012, 010-files-app-FR-013, 010-files-app-FR-014, 010-files-app-FR-015, 010-files-app-FR-016, 010-files-app-FR-017, 010-files-app-FR-022, 010-files-app-FR-023, 010-files-app-FR-026, 010-files-app-FR-027, 010-files-app-FR-028, 010-files-app-FR-030, 010-files-app-FR-031, 010-files-app-FR-032, 010-files-app-FR-033, 010-files-app-FR-034, 010-files-app-FR-035, 010-files-app-FR-036, 010-files-app-FR-037, 010-files-app-FR-050, 010-files-app-FR-051, 010-files-app-FR-052 and 010-files-app-FR-053: every element of contracts/files-app.md's `data-req` table carries exactly its IDs in the rendered app.
  Done: `test/files/data-req.test.tsx` (5 tests): Files on the desktop and a phone with every row of contracts/files-app.md's table, the notices (changed, gone, not kept, names changed, unreadable with its Reset my files), the Playground's items, dialogs and title, and every 010 ID in a `data-req` in the source and the page names one of the spec's 50 requirements.
- [X] T095 Run `npm run traceability` (Constitution III): it exits 0 and its PASS line counts 010's 50 requirements; every row of Requirement Coverage below has a passing test. Record the PASS line here.
  PASS line (2026-12-10, after T094): `PASS: all 577 active requirements in 11 approved specs are covered.` 010's 50 are among them, FR-070 and FR-071 now covered by T080 and T081.
- [X] T096 [P] Verify research R1, FR-006 and SC-008 on the real build: the `os` script's gzipped size against `OS_BUDGET` 154,378 (147,224 at `f43190b`), the sizes of `files-`, `picker-` and `specs-` (research R10's 167,855 bytes at `gzip -9`), the site root's first-load requests unchanged from `main` (same count, no `files-`, `picker-` or `specs-` request, no `cv-files:` read), and Lighthouse on the mobile and desktop profiles at `/` and `/cv` (90+ in every category) and the Files snapshot and timespan runs. "No slower" (FR-006, SC-008) is plan.md's Performance Goals reading: on the same machine, the median of three navigation runs at `/` on each profile, for this branch and for `main`, gives a Performance score, Largest Contentful Paint and Total Blocking Time no worse than `main`'s by more than plan.md's noise margins. Record both branches' figures here; a result outside the margins is a failure, fixed before the PR.
  Done 2026-12-10 on this machine, branch at `ac4022d` against `main` at `2904fe6` built in a temporary worktree. Sizes at `gzip -9`: `os` 154,309 B by `osScriptSize`, 69 under `OS_BUDGET` 154,378; `files-` 28,567; `picker-` 22,648; `specs-` 171,183 (R10's 167,855 grew with the specs' own text since). First load at `/`: the same requests as `main` in both shells (desktop 10, phone 8: the page, `os-` script and style sheet, `register-sw-`, `requirements-`, the fonts), no `files-`, `picker-` or `specs-` request and no `cv-files:` read on either. Lighthouse, median of three navigation runs at `/`, interleaved: mobile Performance 93 (93, 93, 93) vs `main` 94 (94, 94, 94), LCP 3,048 ms vs 3,044 ms (+0.1%), TBT 0 ms vs 0 ms; desktop 100 vs 100, LCP 654 ms vs 654 ms, TBT 0 vs 0. All inside plan.md's margins (Performance at most 2 below, LCP and TBT at most 5% above, 90 or more). The site check's own runs: `/` 96 and 100, `/cv` 99 and 100, every other category 100; Files' snapshot and timespan pass on both profiles.
- [X] T097 [P] Audit Constitution X, IV, V, VII and IX in `package.json`, `packages/`, `tools/`: **X** no new dependency, and the four abstractions of plan.md's table are all that was added (add any other with its reason); **IV** `npm run content-check` passes over Files with no exception added (FR-005), and `npm run token-check` passes with no literal design value; **V** os-core gains only `files` and its metrics, the store sits in `packages/web/src/files/`; **VII** the `cv-app` and `no-script` parts pass and Files' notices show only inside Files; **IX** the icon and glyphs are the design's own. Record the result here.
  Done 2026-12-10. **X**: `package.json` and `package-lock.json` unchanged against `main`; `puppeteer-core` is Lighthouse's own (13.5.0 installs 25.16.0), used for its user flows. Added beside plan.md's four abstractions: `LOADED_BUNDLES` in `scripts/requirements/carried.ts`, a two-entry table, because the bundles load by URL and no import reaches them (T087). **IV**: `npm run content-check` and `npm run token-check` pass, no exception added. **V**: os-core gains only the `files` view and `filesWidth`, `filesHeight`, `filesMargin`, `filesOffset`; the store is `packages/web/src/files/` (`store.ts`, `keep.ts`, `names.ts`, `kinds.ts`, `page.ts`). **VII**: the `cv-app` and `no-script` parts pass in the whole site check; Files' notices render in `files/Notice.tsx` inside Files only. **IX**: the icon (`files/FilesIcon.tsx`) and glyphs (`files/Glyphs.tsx`) are the design's own, original drawings in its colors; comparing the built Files with `design/exports/` by eye is in T101.
- [X] T098 [P] Verify offline behavior against spec.md's Offline Behavior section (Constitution VI), and audit WCAG 2.2 AA, desktop keyboard operation and `prefers-reduced-motion` in Files' states (Constitution VIII): the `accessibility`, `keyboard`, `modes`, `offline` and `lighthouse` parts pass with Files' states. Record the result here.
  Done 2026-12-10. **VI**: the `offline` part's Files steps (T086) walk spec.md's Offline Behavior after one visit in both shells: Files, a folder, a spec's full text from the stored `specs-*.json`, a CV file, and a visitor's file made, saved, renamed and deleted; a copy without the spec text fails with a message. **VIII**: `accessibility` (axe in all 19 Files states), `keyboard` (Files' flow in each shell), `offline` and `lighthouse` (snapshot 90+ in Accessibility, Best Practices and SEO, timespan audits pass) pass with Files' states. The `modes` part did not visit Files, so it now does: each of Files' states with forced colors and reduced motion at once (`check.ts`, tested in `test/shell-states.test.ts` with a copy whose list moves under reduced motion). It found one problem, fixed: an empty file's editor had no edge in forced colors (`files.css` gives it a `CanvasText` border there).
- [X] T099 Run the full verification after T094 to T098: `npm run typecheck`, `npm run test:fast`, `npx vitest run --project slow packages/web/test/files packages/web/test/playground/files.test.ts packages/web/test/terminal/open-path.test.ts packages/web/test/terminal/shared-files.test.ts`, `npm run content-check`, `npm run token-check`, `npm run traceability` and `npm run site-check` exit 0, the last with the part `files`. Record the counts here.
  Done 2026-12-10 on `a11a41e`: `npm run typecheck` exits 0; `npm run test:fast` 1,739 tests in 107 files pass; `npx vitest run --project slow packages/web/test/files packages/web/test/playground/files.test.ts packages/web/test/terminal/open-path.test.ts packages/web/test/terminal/shared-files.test.ts` 111 tests in 18 files pass; `npm run content-check`, `npm run token-check` and `npm run traceability` (577 of 577) pass; `npm run site-check` passes, "No problems. 18 of 18 parts passed.", `files` among them.
- [X] T100 Walk [quickstart.md](./quickstart.md)'s ten steps against `npm run build && npm run serve`, by a script in one headless browser where a script can, recording each step and any difference and fixing it before the PR. Say plainly which steps a script can't show (SC-009's and SC-011's "in under one minute, with no instructions" are a person's).
  Done 2026-12-10 by one scratch Playwright script in one headless Chromium against the built `packages/web/dist` (served as `npm run serve` serves it), taking the test lock: all ten steps pass. 1: Files is after the Playground in the dock and lists `~` as `ls ~` does, in its order. 2: `~/work/independent-contractor` brings the CV forward at that entry, heading focused; Up selects `work`. 3: `010-files-app`'s heading is what `cat` prints and its text equals spec.md byte for byte. 4: make, type, Save, rename, delete; all kept over a reload; `ls` and `cat` agree; `echo hi > ~/hello.txt` shows at once. 5: two tabs see each other's changes well inside 2 s. 6: Save As `fizzbuzz.ts`, the title, ` · Unsaved changes` over a reload, `ts-node` runs the saved text. 7: Reset leaves only the site's files in every app and the Playground's code. 8: every action through Actions with taps at 375 × 812; a `.ts` file is read only with its line. 9: after one visit, offline, steps 1 to 4 again, spec text included. 10: emulated, with `setItem` throwing for `cv-files` keys: the not-kept notice. Open for the owner: `files/keep.ts` shows the notice only when storage is missing or a write throws, while FR-022 and US2 scenario 7 name a private window; if a browser's private window accepts `localStorage` writes, no notice shows there. T101's private-window checks settle it per browser. Also seen, as designed: a file deleted in one tab while open unchanged in another leaves that tab's text unsaved with no file and asks before the next action, as research.md's D11 rule says. A script can't show SC-009's and SC-011's "in under one minute, with no instructions", screen readers, real private windows, real phones, Firefox and WebKit, or a visual judgement: those are T101's.
- [ ] T101 Owner action, by hand: a screen reader through Files in each shell (SC-006, US5 scenario 2 and 3); forced colors in Edge with Files open; the Playground's keys in the current Chrome, Edge, Firefox and Safari; private windows in each browser (FR-022); the built Files and the Playground's dialogs against `design/exports/`. Record each result here and in the PR. Under the interim provision on deferred manual checks, they may wait for the final testing phase: record that here, list them in the PR and leave the task open.
  BLOCKED: deferred by the owner on 2026-12-10 to the final testing phase, under the interim provision on deferred manual checks. List these checks in the PR and leave the task open.
- [X] T102 Open the PR from `010-files-app` to `main` with a Conventional Commits title, e.g. `feat: browse, keep and share the visitor's files in a Files app (010)`, linking 010's `spec.md` and `tasks.md` and the amended `specs/005-os-shell/spec.md`, `specs/006-terminal/spec.md`, `specs/008-typescript-playground/spec.md` and `specs/009-terminal-node/spec.md` (Constitution XI), naming the amendments (FR-060 to FR-063), any superseded tasks, the design update and its sign-off (T104), the missing Penpot link and the deferred manual checks (T101). No AI or Claude attribution (CLAUDE.md).
  Done 2026-12-10: PR #64, https://github.com/alex-profir/CV/pull/64 (opened through the REST API while GitHub's GraphQL answered 503).
- [ ] T103 Run `npm run verify:feature` once on any commit of the PR, use `--failed` after a fix, and name the commit and result in the PR description (Constitution, Merge requirements). Green CI is what merges it, and the owner merges.
  Run 2026-12-10 on `15eeffc` (GNU bash 5 and the GNU tools first on PATH, which `bash-parity` needs): typecheck, traceability, content, tokens pass; test passes, 2,674 tests in 307 files; engines fails. Three engines runs (`--failed`): Firefox's 009-terminal-node-FR-026 "stops at 1 MB with the stopped line" times out at 90 s each time; WebKit's 008 `limits.test.ts` and `stop.test.ts` timing tests failed in the first two runs (different ones each time) and passed in the third. The Firefox test passes alone on this branch (24.7 s) and on `main` (25.0 s), and `main` at `2904fe6` fails it the same way in the same Firefox batch, so it is not this feature's.
  BLOCKED: `verify:feature`'s engines check fails on this machine on a test that fails on `main` too (009 FR-026 in Firefox, under the batch's own load); nothing can be signed off until that is fixed or accepted by the owner. Result named in PR #64.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies; T001 to T003 run in parallel.
- **Foundational (Phase 2)**: depends on Setup. T004 (design gate) blocks every task that creates or changes UI; T104 (the design update) and the owner's sign-off of it block the parts of T015, T029, T040, T061, T068, T074 and T082 it names. Blocks all stories.
- **US1 (Phase 3)**: after Foundational. Needs nothing stored.
- **US2 (Phase 4)**: after Foundational; its UI extends US1's `Files.tsx`, `List.tsx` and `Preview.tsx`, so in practice after US1.
- **US3 (Phase 5)**: after US2 (the spec: "It depends on Story 2's kept files"); T061's `SaveAs.tsx` is used by US4.
- **US4 (Phase 6)**: after US2 and US3 (saving, the store's changes, `ts-node` on the shared files, `SaveAs.tsx`).
- **US5 (Phase 7)**: after US1 and US2. It needs nothing of US3 or US4, so it can run beside them once US2 is done; T082 to T085 touch Files' views, so they wait for US3's T061 when run beside it.
- **Amendments (Phase 8)**: any time after Foundational; T093 once the stories are done.
- **Polish (Phase 9)**: after everything above.

### Within Each User Story

- Tests are written first and fail before the implementation
- Rules and the store before the bundle's views; the `os` script's parts before the bundle's
- The Terminal's worker (T056) before its session (T057) before programs (T058)
- The picker bundle (T070) before its dialogs (T071) and the Playground's menu (T073)

### Parallel Opportunities

- Setup: T001, T002, T003
- Foundational: T005, T007, T009, T011, T013 (tests, different files); T006, T008, T010, T012 once their tests exist
- US1: T017 to T023; then T026 and T027 beside T024
- US2: T033 to T037
- US3: T046 to T055
- US4: T064 to T069
- US5: T076 to T081
- Amendments: T088 to T092
- Polish: T094, T096, T097, T098

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Write test/files/unit/listing.test.ts, covers 010-files-app-FR-002 and 010-files-app-FR-005"
Task: "Write test/files/app.test.ts, covers 010-files-app-FR-001"
Task: "Write test/files/browse.test.ts, covers 010-files-app-FR-002, -FR-003, -FR-004 and -FR-010"
Task: "Write test/files/open.test.ts, covers 010-files-app-FR-011"
Task: "Write test/files/preview.test.ts, covers 010-files-app-FR-013 and 010-files-app-FR-014"

# Then the independent pieces together:
Task: "Give the CV app a target in packages/web/src/apps/cv/target.ts"
Task: "Write files/listing.ts"
Task: "Read each spec's text in packages/web/scripts/spec-list.ts and write assets/specs-<hash>.json"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational, including the design gate (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: browse at 1440 and 375 px, compare with `ls`, open a CV file and a spec
5. Demo if ready

### Incremental Delivery

1. Setup + Foundational → the store, rules and bundle plumbing
2. US1 → browsing (MVP)
3. US2 → the visitor's own files, kept
4. US3 → one set of files with the Terminal, programs and tabs
5. US4 → the Playground's files
6. US5 → access and offline across all of it
7. Amendments and polish → one PR

A new feature's stories ship in its single PR (Constitution XI), with the amendments of 005, 006, 008 and
009; the increments above are checkpoints within it.

---

## Requirement Coverage

| Requirement | Test task(s) |
|-------------|--------------|
| 010-files-app-FR-001 | T005, T018, T094 |
| 010-files-app-FR-002 | T007, T017, T019, T094 |
| 010-files-app-FR-003 | T019, T094 |
| 010-files-app-FR-004 | T019, T034, T094 |
| 010-files-app-FR-005 | T017 (and T097's content check) |
| 010-files-app-FR-006 | T013, T023, T069 |
| 010-files-app-FR-007 | T076 |
| 010-files-app-FR-010 | T009, T019 |
| 010-files-app-FR-011 | T009, T020 |
| 010-files-app-FR-012 | T009, T068, T094 |
| 010-files-app-FR-013 | T009, T021, T068, T094 |
| 010-files-app-FR-014 | T021, T022, T094 |
| 010-files-app-FR-015 | T035, T094 |
| 010-files-app-FR-016 | T035, T094 |
| 010-files-app-FR-017 | T053, T094 |
| 010-files-app-FR-020 | T033, T036, T052 |
| 010-files-app-FR-021 | T037 |
| 010-files-app-FR-022 | T033, T036, T094 |
| 010-files-app-FR-023 | T011, T035, T094 |
| 010-files-app-FR-024 | T011, T046, T048, T052 |
| 010-files-app-FR-025 | T049, T054 |
| 010-files-app-FR-026 | T011, T033, T034, T046, T094 |
| 010-files-app-FR-027 | T007, T033, T036, T094 |
| 010-files-app-FR-028 | T033, T036, T094 |
| 010-files-app-FR-030 | T007, T034, T094 |
| 010-files-app-FR-031 | T011, T034, T052, T094 |
| 010-files-app-FR-032 | T011, T034, T094 |
| 010-files-app-FR-033 | T007, T034, T094 |
| 010-files-app-FR-034 | T011, T034, T094 |
| 010-files-app-FR-035 | T076, T094 |
| 010-files-app-FR-036 | T077, T094 |
| 010-files-app-FR-037 | T078, T094 |
| 010-files-app-FR-038 | T079 |
| 010-files-app-FR-040 | T046, T047, T048, T052 |
| 010-files-app-FR-041 | T050, T051 |
| 010-files-app-FR-050 | T066, T067, T094 |
| 010-files-app-FR-051 | T067, T069, T094 |
| 010-files-app-FR-052 | T065, T067, T094 |
| 010-files-app-FR-053 | T064, T067, T094 |
| 010-files-app-FR-054 | T065, T067 |
| 010-files-app-FR-055 | T065, T067 |
| 010-files-app-FR-056 | T064, T067 |
| 010-files-app-FR-057 | T067 |
| 010-files-app-FR-060 | T088 |
| 010-files-app-FR-061 | T088 |
| 010-files-app-FR-062 | T088 |
| 010-files-app-FR-063 | T088 |
| 010-files-app-FR-070 | T080 |
| 010-files-app-FR-071 | T081 |
| 010-files-app-FR-072 | T055 |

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

## Phase 10: Convergence

- [X] T105 Settled by the spec (Session 2026-12-10): FR-022 and US2 scenario 7 no longer promise a notice in a private window, and `src/files/keep.ts` already shows it when storage is missing, full or a write throws. No code change.
- [X] T106 Per FR-023 and its Session 2026-12-10 edge case (a brief overshoot from two writers is accepted): add one fast test in `test/files/unit/store.test.ts` that, with the total already past 1 MB, a write that adds to it is refused with FR-023's message and one that shrinks it is allowed. Fix the store if the test fails.
  Done 2026-12-10: the test failed (a shrinking write was refused while over 1 MB); `store.ts`'s `fits` now lets any change that adds nothing through.
- [X] T107 Bring `open`'s help in line with `open files` and paths, per FR-041 and FR-061's amendment of 006 FR-014 (partial). `packages/web/src/shell-text.ts`'s `open` entry still says "Open cv, playground or about in the shell", while `open`'s error reply already names `files` (T060). 006 FR-008's `open <name>` row says the same, and FR-061 doesn't list FR-008. Under Constitution XI's light route, mark that row in `specs/006-terminal/spec.md` `Amended 2026-12-10 (010-files-app)` with its old words, as 008's mark beside it does. Then update `shell-text.ts`'s `args`, `description` and `help` for `open` to name `files` and a path, and extend `test/files/unit/amendments.test.ts` and the test that pins `help`'s rows (`packages/web/test/terminal/engine/help.test.ts`). Check whether `shell-text.ts` is in the `os` script. If the longer words don't fit `OS_BUDGET`'s 69 bytes, mark this `BLOCKED:` for the owner instead of raising the budget.
  Done 2026-12-10: `shell-text.ts` isn't in the `os` script (its own comment: only the shell's worker prints it), so `OS_BUDGET` is untouched. `open` reads `<name | path>`, "Open cv, playground, about, files or a path", and its help names Files and paths; its usage reply's "one name, cv or about" (stale since 008) is now "one name or path". 006 FR-008's row and its mark, the Session 2026-12-10 answer, and `specs/006-terminal/design/wireframes.md`'s `help` frame and `open` reply row (dated notes; no export reaches either) follow. The row's exact text is pinned in `packages/web/test/terminal/engine/commands.test.ts`, not `help.test.ts`, which checks every description against site text; `replies.test.ts` pins the usage reply; `amendments.test.ts` checks the row and its mark.

---

## Phase 11: Revision 2026-12-10, Playground file windows

Spec Session 2026-12-10 and plan.md "Revision 2026-12-10". UI tasks (T115 to T118) wait for T108's
sign-off. T109 to T114 change no design and may start at once.

- [X] T108 Bring the approved design in line with the revised spec before any UI task that shows these states (Constitution II), as T104 did: in the Penpot page **012 Files — Graphite** and `design/wireframes.md`, add the plain Playground beside two file windows (titles `~/fizzbuzz.ts` and `~/sort.ts`, one marked unsaved), the dock with three Playground windows open, the close question for a file window with unsaved changes (Save, Don't Save, Cancel), and the too-many-windows message (FR-050 to FR-055), with their Site text rows. Export them to `design/exports/`, open a "Design update (T108)" section in `design/review.md` with the exports' commit and date, and mark this task `BLOCKED:` until the owner signs.
  Done 2026-12-10 but the sign-off: boards D24 to D27 in the Penpot page (a new row at y 9700), exports `desktop-24-playground-windows-1440.png` to `desktop-27-playground-too-many-1440.png`, `design/wireframes.md`'s D24 to D27 and six Site text rows, `design/README.md`'s table, and `design/review.md`'s "Design update (T108)". For the owner: one dock item for all Playground windows (D25), the too-many message as a dialog over the front Playground window (D27), and D20's "Don't save" kept.
  Signed by the owner 2026-12-14 (`review.md` "Design update (T108)"), so T115 to T118 may go into the code.
- [X] T109 [P] Shell windows by id in `packages/os-core` (plan.md "Shell"): `WindowState.id`, `focused`, `Session`, `FocusTarget` and `specs` keyed on window ids, `AppDeclaration.documents`, and reducer actions that open, focus and close a window by id. One-window apps keep their view id as window id. Extend `packages/os-core/test/reducer.test.ts`: a documents app holds its own window and two file windows, the dock focuses the app's own window, closing one file window leaves the others, and a second open of the same id focuses it. Existing shell tests must pass unchanged.
  Done 2026-12-10: `WindowId` (`playground:<path>` for a document), an optional `WindowState.id` (absent: the view's id, so every existing state, selector and test holds), `idOf` and `viewOf`, `AppDeclaration.documents`, and `focused`, `Session`, the window `FocusTarget`s, `specs` and the window actions keyed on window ids. Only an app declaring `documents` opens a document id; a document's window cascades `playgroundOffset` from the app's front window, shortened as the Playground's is. The invariants helper checks one window per id. Four new tests in `packages/os-core/test/reducer.test.ts`; the other 129 os-core tests pass unchanged, and the web's types follow (`Os.tsx`, `MenuBar.tsx`, `shell-props.ts`, `ShowSpecs.tsx`) with no change in behavior.
- [X] T110 Record FR-060's new parts in `specs/005-os-shell/spec.md` as Constitution XI sets (dated session naming 010-files-app, FR-012 and the assumption "One window per app" marked `Amended 2026-12-10 (010-files-app)` with their old words), and re-record FR-062's changed words in `specs/008-typescript-playground/spec.md` (FR-019: each file's unsaved text; FR-080: Reset in a file's window resets only the settings). Extend `test/files/unit/amendments.test.ts` for both.
  Done 2026-12-10: 005 gains a Session 2026-12-10 question and a header line for the windows, FR-012 (one window of its own, and one per open file for an app like the Playground) and the assumption "One window per app", each with its old words in an `Amended 2026-12-10 (010-files-app)` mark. 008's FR-019, FR-080, the assumption "What the Playground remembers", its header and its session answer take the revised words; their marks keep the words `main` has. `amendments.test.ts` checks both (7 tests).
- [X] T111 Measure the `os` script after T109 and set `OS_BUDGET` per plan.md "`os` budget" (at most 155,402 B), recording the size and Session 2026-12-10 in its comment. Past that, mark `BLOCKED:` for the owner.
  Done 2026-12-10: `os` measured 154,573 B after T109 (154,329 before it), so `OS_BUDGET` is 155,402, the plan's cap (the last raise's 5% margin is larger), with Session 2026-12-10 in its comment; the build passes.
- [X] T112 Playground instances per window (plan.md "Playground instances"): move the controller, session store, picker state and title into a per-window instance; share Monaco and the TypeScript worker; keep each window's model from seeing the others' top-level declarations (FR-057), settled in research.md as R-next. Add a test that `const x = 1` in two windows gives no error in either, and that a run and Stop in one window leave the other's run alone. Existing Playground tests must pass for the plain Playground.
  Done 2026-12-14: the engine half (5905a01: api 3, a model per window's `uri`, providers registered once, options shared) and the controller half: `createPlayground(uri?)` in `controller.ts` gives each window its session, engine, checker, runner (`running.ts`'s `createRunner`, its own sandbox, logs and stuck popup), messages, editor view and picker; `plain` is the dock's window and the only one with the kept plain code and shared links. Shared: the engine's download (one module; a close aborts it only when no other window waits), the options, whether storage keeps, and the kept record. The window's content provides its Playground through `Here`, which `useSession` reads. The picker bundle mounts once a page and makes each window's file rules from its link. Research R20 records it, R14 a dated note; 008's `data-model.md` (format 2) and `contracts/engine.md` (api 3, `uri`) carry dated notes (`Amended again 2026-12-14 by 010-files-app`, `Amended 2026-12-14 by 010-files-app`). Mutation check: `moduleDetection` legacy makes `windows.test.ts` fail with 2451. Tests: 211 fast tests and the Playground browser suite (421 of 422; `editing.test.ts`'s one setup timeout passed alone) and the Files browser tests (92). `os` 155,278 B of 155,402 (154,806 before): the instance's keys are one or two letters, which saved 175 B, and 124 B are left for T115 to T118.
- [X] T113 [P] Kept state format 2 in `src/apps/playground/kept.ts` (plan.md "Kept state"): drafts by path, reading format 1 once as planned, dropping a draft whose file is gone. Extend `test/playground/unit/kept.test.ts`: format 1 with a file and changed code becomes that file's draft, a draft of a deleted file is dropped, and a reload keeps the plain code and each draft.
  Done 2026-12-14: `kept.ts` writes `{ format: 2, code, options, drafts }` and reads format 1 once (a file that exists: its changed code becomes its draft and the plain Playground starts from the starting code; a file that is gone, or none: the code stays the plain code, so nothing is lost). A draft whose file is gone, or whose text equals the file's, is dropped on each read and write. The controller keeps the plain code and the open file's draft apart; no file reopens on a reload, and Open shows a file's draft marked unsaved (picker link `d`); Save As from the plain Playground puts its kept code back to the starting code (link `p`); a shared link or Reset that closes the file after Don't save drops its draft; Reset keeps other files' drafts. `contracts/playground.md` Kept code and `data-model.md` follow. Tests: `test/playground/unit/kept.test.ts` (format 2, format 1 with and without its file, drafts dropped, a reload keeping both, opening a draft, Save As from plain), `test/playground/kept.test.ts` and `files.test.ts` now expect format 2 and a reload that reopens no file; 46 browser tests and 211 unit tests pass. `os` 154,807 B of 155,402.
- [X] T114 [P] Per FR-056 and its edge case: Reset my files keeps each open file window's text, unsaved with no file, and drops drafts of files with no window; a shared link opens in the plain Playground and leaves file windows as they are. Extend `test/playground/files.test.ts`.
  Partly done 2026-12-14: Reset my files with `~/a.ts` open and unsaved and a kept draft of `~/b.ts` leaves the window's text, titled `Playground · Unsaved changes`, and no draft kept (`test/playground/files.test.ts`, passing; the drafts go by T113's rule that a draft of a gone file is dropped).
  Done 2026-12-14 with T115's windows: a shared link with `~/a.ts`'s window open and unsaved replaces the plain Playground's code, asks nothing, and leaves `~/a.ts`'s window, title and kept draft as they were (`test/playground/files.test.ts`). The Reset my files case now runs in `~/a.ts`'s own window.
- [X] T115 Open files in windows of their own (FR-012, FR-041, FR-050, FR-051): one `openFile(path)` used by Files, the Terminal's `open <path>` and Open; focus an open window; refuse past 5 Playground windows with the signed site text; the dock opens or focuses the plain Playground with its kept code. Tests for US4 scenarios 1 and 3 and the 5-window limit, with `data-req` on the new controls.
  Measured 2026-12-14: after T112 `os` is 155,278 B of 155,402. On the local branch `010-files-app-t115-measure` (2a5c6f9, not for merge), passing the window id to each Playground window's content, title, menu items and close takes it to 155,373 B (29 B left). The rest of T115 can mostly live in the picker bundle (outside `os`): measure its `os` side (target to `playground:<path>`, engine disposal on close, the call into the picker) before building; mark `BLOCKED:` only if the measured size passes 155,402 B.
  Unblocked 2026-12-14: the owner raised the cap to 156,426 B (spec Session 2026-12-14). What stopped it: the `os` script's budget. The least `os` side of file windows, measured 2026-12-14 on the local branch `010-files-app-t115-measure` (9b36423, not for merge) after `npm run build`, is 155,451 B, 49 B over `OS_BUDGET`'s 155,402 (plan.md "`os` budget", spec Session 2026-12-10). By piece: window ids to each Playground window's content, title, menu items and close 155,373 (+95 on 155,278); `View.tsx` leaving a code file's window to the picker +10; a file window's engine starting from its draft or file text, its picker then taking the file +27; closing a file window disposing its model and leaving the shared set +11; `documents: true` on the Playground +6; `beforeClose` given the window so each asks on its own (T116) +24. Without T116's piece, T115 alone is 155,427 B, still 25 B over. Not yet counted: scoping the selectors that assume one Playground (`focusExamplesButton`, `focusOptionsButton`, `focusMenuTitle`, panel ids, `showing()`), and how a window keyed `playground:<path>` changes its id when its file is renamed (T117) or Save As makes the plain window a file's (T116): the plan names no re-key action, and one in `os-core`'s reducer is `os` bytes too. The 5-window refusal, `openFile` and focusing an open window can live in the picker bundle. For the owner: raise the cap in the spec and plan (at least 49 B more; the selectors and any re-key action come on top, so measure those before settling the number), or name what in `os` to cut. `OS_BUDGET` is left at 155,402.
  Done 2026-12-14: a file's window id is `playground:` and its place URI-encoded (`playground:~%2Ffizzbuzz.ts`), so a name with spaces or quotes is safe in DOM ids, `aria-labelledby` and selectors; `viewName` decodes it, so the title bar, the Window menu, the controls' labels and the dock read `~/fizzbuzz.ts` (one new os-core test). The shell keys windows by id throughout (`Desktop`, `Window`, `TitleBar`, `ResizeHandles`, `Pad`, `MenuBar`, `focus.ts`, `os-state.ts`, the inspector's ids), and the dock's one Playground item is open while any Playground window shows (D25). `apps/playground/windows.ts` holds the id, its path and D27's check, which the Terminal reads too; `instances.ts` holds each window's Playground and `openFile`: Files, the Terminal's `open <path>` and Open all reach it through `AppOs.open` with a Playground target (each `View` now lends its handle to the bundles, so `host.open` works with Files never opened). An open file's window comes to the front; with 5 Playground windows open, nothing opens, D27 shows over the front Playground window (picker `tm`, `filesText.tooManyHeading`, OK), and the Terminal's `open` replies with `siteText.playground.tooMany`. A file's window starts from its kept unsaved text or its file, on a model of its own (`file:///<n>.ts`, never the path), reading what is kept first, so a draft shows after a reload with no plain Playground opened; its picker then takes the file (`lp`, no replace). Open no longer asks D20: this window keeps its text. Closing a file's window drops its draft, disposes its model and leaves the shared set before the kept record is written; the plain Playground is told apart by identity. The panels give focus back to their own window's button, and the picker's dialogs to their own window's editor (`Frame`'s `home` may be a function). Tests: `test/playground/files.test.ts` (US4 scenario 3 with a quoted, spaced name; the 5-window limit from the Terminal and Files; the Open, reload and Reset my files cases moved to file windows), `test/files/open.test.ts` (a second code file opens beside the first, asking nothing), the picker's unit tests (`lp`, Open opening a window). The Playground's ids (`playground-tab-*`, the panels' and popups') no longer repeat across windows: each window after the first adds `-<n>` (the instance's `i`), and a test with two windows' options panels open finds no repeated id and nothing from axe (2026-12-14, with T119). `os` 155,809 B (cap 156,426).
- [X] T116 Save, Save As and closing (FR-052, FR-055 and the edge cases): Save As makes the window the file's and sets the plain Playground's kept code back to the starting code; Save As onto a file open in another window closes that window, or is refused when it has unsaved changes; closing a file window with unsaved changes asks Save, Don't Save or Cancel as signed in T108. Tests for US4 scenarios 1, 2 and 4 and the Save As edge case.
  Done 2026-12-14: os-core's `rekey` action gives a window a new id, focus, a keyboard session and its spec view following, a window already at that id going; the window keeps its first id as `key`, by which the desktop draws it, so the same element stays (a new window whose id is a moved window's key gets a free one). Three os-core tests. The picker tells the Playground the file a window holds after Save and Save As (link `r`); the controller re-keys its instance and the window (`osAct`, which `Os.tsx` lends through `os-state.ts`), closes a clean window already holding that file, and, for the plain Playground, starts a new `plain` with the starting code, so the dock next opens it (FR-050, FR-052). Each Playground after the first has its own model uri, so a new plain Playground never shares the old one's model. Save As onto a file another window holds with unsaved changes is refused after D23's Replace with T108's text (link `o`, picker `u`, refusal `openElsewhere`). Closing a file's window with unsaved changes asks D26 with Save focused (D20's `(Save)`; `Frame`'s `first`), and Cancel puts focus back in the editor (`toHome`); closing writes the kept record at once. Tests: `test/playground/files.test.ts` (US4 scenarios 1 and 2 with the same window element; scenario 4; the Save As edge case both ways; the Save As, `mv`/`rm` and replace tests moved to the file's window), and the picker's unit tests. `os` 156,091 B (cap 156,426).
- [X] T117 Reload and outside changes (FR-053, FR-054): after a reload no Playground window opens, and opening a file with a draft shows it marked unsaved; a file window follows a rename, takes outside changes when clean, and keeps its text unsaved with no file when its file is deleted. Tests for US4 scenario 5 and the rename and delete edge cases per window.
  Done 2026-12-14: a file's window follows a rename with its id (the picker's store watch calls `r`, T116's re-key), so opening the new name brings it forward; outside changes and deletion were already per window (T112's picker per window). Tests: `test/playground/files.test.ts` (no Playground window after a reload, then the file's draft marked unsaved, in US4 scenarios 1 and 2's test; two windows where `mv` moves only one, a clean window takes the Terminal's `echo`, and `rm` leaves only its window unsaved with no file). Left as is: a window whose file was deleted keeps the file's id, so opening a new file at that path brings that window forward.
- [ ] T118 Reset in a file window resets only the settings (FR-056); the plain Playground's Reset works as 008 sets. One test each.
  BLOCKED: the signed design has no words for Reset in a file's window. 008's popup ("The starting example and the default options come back, and your code is no longer kept in this browser. Until you edit again, Undo brings your code back.") and its done message ("The Playground was reset to the starting example and the default options.") would both be untrue there, and the Rules forbid words the design doesn't hold. For the owner: sign words for the popup and the done message in a file's window (design D26's row, `wireframes.md` Site text, `review.md`), such as "Reset the settings?" / "The default options come back. The code in this window stays as it is." / "The options were reset to the defaults.", with no Undo. The code is small: in `resetPlayground`, a file's window sets the default options and says so, nothing else (about 40 B of `os`; 229 B left at 156,197 after T119's fixes). `OS_BUDGET` is set (2026-12-14): 156,091 B measured after T117, plus the last raise's 5% margin, passes the cap, so it stays at the cap, 156,426, recorded in `build-site.ts` with Session 2026-12-14.
- [ ] T119 Run `npm run traceability` and the affected tests, update `quickstart.md`'s Playground steps for file windows, run `npm run verify:feature` (GNU bash 5 first on PATH), record the result here, and update PR https://github.com/alex-profir/CV/pull/65's description: what changed, the 005 and 008 amendments, the new budget, and the design sign-off.
  In progress 2026-12-14: `npm run traceability` passes (577 of 577); `quickstart.md`'s steps 6 to 8 cover file windows. `npm run verify:feature` on 191957d (GNU bash 5 first): typecheck, traceability, content and tokens pass; test fails on one test outside this work, `test/terminal/shell/bash-parity.test.ts` `jq -nc '.a=1,(.a|=2),(.a//=3),(.a+=1)'` (1 of 2718). Not done yet: the three fixes in `.specify/handoff.md`, then a full run and the PR description (the branch is 5 commits ahead of origin; nothing pushed).
