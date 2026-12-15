# Implementation Plan: Files

**Branch**: `010-files-app` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-files-app/spec.md`

**Design**: [design/review.md](./design/review.md): the Penpot page **012 Files — Graphite**, exported at
`dea6da0`, approved by the owner 2026-12-09. Its Penpot link is still to be added, which the interim
provision on local mockups allows for a design that exists in Penpot.

## Summary

Files, in both shells, browses the same tree the Terminal shows, opens each file in its app, and lets
the visitor make, edit, rename and delete their own files, kept in their browser. The page gets one
store of the visitor's files, kept in `localStorage` one key per entry and shared with other tabs
through `storage` events; the Terminal's shell worker and running programs become its clients, synced
before each request and compared with what they started from, so the last write wins. Files' interface
loads as a bundle of its own on first open, using the shell's React, because the `os` script has 7,154
bytes left in its budget and FR-006 forbids loading Files earlier. The Playground gains Open, Save and
Save As, with its dialogs in a second small bundle, and the specs' full text is published as one
precached JSON file.

Details in [research.md](./research.md): delivery R1 and R2, the store R3, keeping R4, tabs R5, the
Terminal R6, programs R7, names R8, the site's files R9, spec text R10, opening R11, the editor R12,
keys R13, the Playground R14, space R15, access R16, checks R17, amendments R18, tokens R19. Interfaces
are in [contracts/](./contracts/).

## Technical Context

**Language/Version**: TypeScript with erasable syntax and TSX on Node.js 26, as 001 to 011. Browser
code bundled by Vite 8.

**Primary Dependencies**: none new. Reused: React 19 (the `os` script's, lent to the two new bundles),
006's `TerminalFs`, tree and block builders, session and shell worker, 009's program host and runtime,
008's session, kept code and menu, 007's "Show specs", 004's service worker, and `lighthouse`'s own
`snapshot` API through the `puppeteer-core` it already installs.

**Storage**: `localStorage`: `cv-files:<path>` per visitor's entry and `cv-files-renamed` (research R4);
008's `cv-playground` record gains `file`. Nothing else, and never `/tmp`.

**Testing**: Vitest fast tests for the store, keeping, names, kinds and the Terminal's sync in
`packages/web/test/files/unit/` (added to the fast set); Playwright browser tests in the slow set;
a new site-check part `files`, and Files' states in the `offline`, `accessibility`, `keyboard` and
`lighthouse` parts (research R17).

**Target Platform**: current main browsers, desktop and phone.

**Project Type**: web, a new app with amendments to 005, 006, 008 and 009.

**Shells**: Both, matching the spec's Shell Scope; the Playground's files on desktop only.

**Offline Approach**: Files' and the picker's bundles, their style sheets and `specs-<hash>.json` are in
`assets/`, precached by the service worker's install on the first visit (R1, R10). The store needs no
network. Everything in the spec's Offline Behavior then works offline.

**Performance Goals**: no new request and no storage read at first load (FR-006, SC-008). The `os`
script does grow, by about 6.2 KB gzipped (Constraints), so "no slower" is read and checked as: the
`os` script stays within `OS_BUDGET`; the site root's first load makes the same requests as `main`'s,
none for `files-`, `picker-` or `specs-`; and on the same machine, the median of three Lighthouse
navigation runs at `/` on each profile gives a Performance score no more than 2 points below `main`'s,
and Largest Contentful Paint and Total Blocking Time no more than 5% above `main`'s, while staying at
90 or more (T096). With Files open, Lighthouse's snapshot mode gives no Performance score, so SC-008's
"every category with Files open" is checked as: a snapshot with Files open scoring 90 or more in
Accessibility, Best Practices and SEO, and a timespan around opening Files whose performance audits
(Total Blocking Time, Cumulative Layout Shift, Interaction to Next Paint) pass (T081, T087); the
Performance score is the root's navigation runs. Files' view updates in the same task as a change in
the page and within 2 s in another tab (FR-024, FR-025); a list of 500 entries renders and scrolls
without a long task over 50 ms.

**Constraints**: the `os` script's budget, **147,224 of 154,378 bytes at `f43190b`, 7,154 left**, of which
Files' share is estimated at about 6.2 KB (R1); one `os` file; the bundles one file each with no
import; 1 MB of visitor's files across every app; storage writes whole or not at all.

**Scale/Scope**: 50 requirements, 4 amended specs, about 90 to 120 tasks; Files' interface and the
store are the largest parts.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design: unchanged.*

| # | Principle | Check | Status | Evidence |
|---|-----------|-------|--------|----------|
| I | Spec First | spec.md `Status: Approved`; this plan holds the "how", the spec holds none | Pass | Approved by the owner 2026-12-09; storage, bundles and keys are named only here |
| II | Design Gate | design/ has wireframe, PNGs, Penpot link, signed review.md; or an interim local mockup with PNGs and signed review.md; or spec says "No UI" | Pass, with T104 | Wireframes, 35 exports and `review.md` signed 2026-12-09. The design is in Penpot; its link may be added later under the interim provision on local mockups ("only its Penpot link may be added later"). This plan departs from the signed design in three places, and the design is updated and signed again before their code (T104, since Files hasn't shipped and Principle II's small adjustments apply only to shipped features): D16's keys (R13: `Option+Shift+N` is a shell shortcut, FR-007, and Enter opens, FR-035), P08's line (FR-012 names `node` and `ts-node`), and two states the design lacks, the folder deleted elsewhere (spec edge case) and the bundle that failed to load (R1). contracts/files-app.md's wording rule applies only after Files ships |
| III | Traceable Requirements | Every FR has a planned test and, if UI, a `data-req` target (see Requirement Traceability) | Pass | Table below; `data-req` targets in [contracts/files-app.md](contracts/files-app.md) |
| IV | One Source of Truth | CV data read only from `packages/content`; styles use tokens only | Pass | Names from `buildFileSystem`, text from the CV document and the specs (R9, R10); the design's new tokens go in the token export (R19) |
| V | Shared Core, Per-Shell Scope | Apps declare shells; shared logic in `os-core`; matches spec Shell Scope | Pass | Files declares both; os-core gains `files` in `ViewId` and its metrics. The store is app-level, beside the Terminal's file system, as 006 placed it, and both shells use it |
| VI | Offline by Default | Offline Approach delivers everything the spec lists as offline | Pass | R1, R10; FR-070's steps in the `offline` part |
| VII | Recruiter First | No added steps before the CV; `/cv` stays server-rendered | Pass | Files adds a dock and home-screen icon only; nothing loads or shows until it is opened; notices stay inside Files |
| VIII | Accessible and Fast | WCAG 2.2 AA, desktop keyboard operation, reduced motion, Lighthouse 90+ planned and verifiable | Pass | R13, R16; Files' states in the accessibility, keyboard and Lighthouse parts; nothing at first load |
| IX | Original Design | No Apple icons, fonts, wallpapers or other Apple assets | Pass | The design's own folder glyph and icon, signed in `review.md` |
| X | Simple and Vetted | Every new dependency, skill and abstraction listed below with a reason | Pass | No dependency; abstractions below |
| XI | Features and Amendments in Pull Requests | New feature in one PR, with the amendments it makes | Pass | One PR, amending 005, 006, 008 and 009 (FR-060 to FR-063, R18), linking each spec |

## Requirement Traceability

Fast tests are under `packages/web/test/files/unit/`, browser tests under `packages/web/test/files/`
unless a path says otherwise, site-check tests under `tools/site-check/test/`. Each test's name
carries `010-files-app-FR-###`.

| Requirement | Test(s) | UI target (`data-req`) |
|-------------|---------|------------------------|
| 010-files-app-FR-001 | `app.test.ts`: dock and home-screen order, opens, front, minimize, close, one window | Files' root |
| 010-files-app-FR-002 | `listing.test.ts` (fast): same names and order as `TerminalFs` at every folder; `browse.test.ts`: glyph and slash | The list |
| 010-files-app-FR-003 | `browse.test.ts`: place, up selects the folder left, home, nothing above home | Files' root, the place |
| 010-files-app-FR-004 | `browse.test.ts`: kind, size, time; read only in words | Each row |
| 010-files-app-FR-005 | Content check over the build, no exception added; `listing.test.ts`: a changed CV fact changes Files' name | Non-UI |
| 010-files-app-FR-006 | `first-load.test.ts`: no request for `files-`, `picker-`, `specs-` before opening, by resource timing; build check | Non-UI |
| 010-files-app-FR-007 | `keyboard.test.ts`: every shell shortcut still works with Files focused | Non-UI |
| 010-files-app-FR-010 | `browse.test.ts`: Enter on a folder | The list |
| 010-files-app-FR-011 | `open.test.ts`: an entry, a section, `cv.json`; heading focused and announced | Non-UI |
| 010-files-app-FR-012 | `open.test.ts`: desktop opens the Playground; phone shows the preview and the line | The code file's line |
| 010-files-app-FR-013 | `preview.test.ts`: `readme` as `cat` shows it, as text, read only; a visitor's code file read only | The preview |
| 010-files-app-FR-014 | `preview.test.ts`: heading as `cat`, full text; `build.test.ts`: text equals the repository's, missing text fails | The spec's heading and text |
| 010-files-app-FR-015 | `edit.test.ts`: new file opens empty, Save writes, key, Tab leaves, refused save keeps text | The editor and Save |
| 010-files-app-FR-016 | `edit.test.ts`: unsaved mark in words, the question before each move, nothing kept on reload | The editor and Save |
| 010-files-app-FR-017 | `edit.test.ts`: changed with and without a draft, renamed, deleted, Save asks name and folder | The notices |
| 010-files-app-FR-020 | `keep.test.ts` (fast): written as changed, read back; `keeping.test.ts`: reload, new context, `/tmp` gone | Non-UI |
| 010-files-app-FR-021 | `requests.test.ts`: no request carries a name or text, both shells | Non-UI |
| 010-files-app-FR-022 | `keep.test.ts` (fast): a throwing storage; `keeping.test.ts`: storage off, the notice in Files only | The not-kept notice |
| 010-files-app-FR-023 | `store.test.ts` (fast): the limit with `/tmp` counted, nothing changed; `edit.test.ts`: D10 | The space meter |
| 010-files-app-FR-024 | `store.test.ts` (fast): subscribers told at once; `shared-files.test.ts` (terminal): Files updates without a refresh | Non-UI |
| 010-files-app-FR-025 | `store.test.ts` (fast): `storage` events, last write wins; `tabs.test.ts`: two tabs, within 2 s | Non-UI |
| 010-files-app-FR-026 | `store.test.ts` (fast); `manage.test.ts`: the dialog's counts, every app, the Playground's code untouched | Reset my files |
| 010-files-app-FR-027 | `names.test.ts` (fast): suffix before the extension; `keeping.test.ts`: moved and said once | The names-changed notice |
| 010-files-app-FR-028 | `keep.test.ts` (fast); `keeping.test.ts`: D15, site files listed, CV, Terminal and Playground still work | The unreadable notice |
| 010-files-app-FR-030 | `manage.test.ts`: names, selected, name field open | New Folder, New File |
| 010-files-app-FR-031 | `manage.test.ts`: renamed in Files and the Terminal at once | Rename, the name field |
| 010-files-app-FR-032 | `manage.test.ts`: the dialog names the entry and counts all it holds | Delete and its dialog |
| 010-files-app-FR-033 | `names.test.ts` (fast): each refusal, case folding as the Terminal; `manage.test.ts`: message, name kept | The name field |
| 010-files-app-FR-034 | `manage.test.ts`: no rename, delete, edit or new inside site entries; the message | The read-only message |
| 010-files-app-FR-035 | `keyboard.test.ts`; site-check `keyboard` part | The list |
| 010-files-app-FR-036 | `screen-reader.test.ts`: names, kinds, read only, announcements, focus after rename and delete | The list |
| 010-files-app-FR-037 | `mobile.test.ts`: Actions, 44 px targets, taps only | The Actions menu |
| 010-files-app-FR-038 | `layout.test.ts`: 320 px, 200% text, long names, reduced motion | Files' root |
| 010-files-app-FR-040 | `shared-files.test.ts` (terminal): commands, redirects, vim and programs write what Files shows, and back; `sync.test.ts` (fast): base comparison | Non-UI |
| 010-files-app-FR-041 | `open-path.test.ts` (terminal): `open files`, `open .`, `open ./about`, `open about`, missing, outside home | Non-UI |
| 010-files-app-FR-050 | `files.test.ts` (playground): menu items and keys; `keys.test.ts` updated | The menu items |
| 010-files-app-FR-051 | `files.test.ts` (playground): Open dialog, title | The title, Open |
| 010-files-app-FR-052 | `files.test.ts` (playground): Save, Save As, refusals, replace question | Save As |
| 010-files-app-FR-053 | `files.test.ts` (playground): unsaved mark, kept across reload; `unit/kept.test.ts` | The title |
| 010-files-app-FR-054 | `files.test.ts` (playground): changed, renamed, deleted | The Playground's message |
| 010-files-app-FR-055 | `files.test.ts` (playground): the question before Open, an example, a link, Reset | The question |
| 010-files-app-FR-056 | `files.test.ts` (playground): a link opens with no file; Reset closes it unwritten | Non-UI |
| 010-files-app-FR-057 | `files.test.ts` (playground): an import of another file isn't resolved | Non-UI |
| 010-files-app-FR-060 | `amendments.test.ts`: 005's assumption, marked with 010 | Non-UI |
| 010-files-app-FR-061 | `amendments.test.ts`: 006's requirements, entity, assumptions and scope lines | Non-UI |
| 010-files-app-FR-062 | `amendments.test.ts`: 008's requirements, assumption and scope line | Non-UI |
| 010-files-app-FR-063 | `amendments.test.ts`: 009's assumption | Non-UI |
| 010-files-app-FR-070 | Site-check `offline` part and its test: Files' steps in each shell | Non-UI |
| 010-files-app-FR-071 | Site-check `accessibility`, `keyboard` and `lighthouse` parts with Files' states; `lighthouse` adds a snapshot and a timespan with Files (Performance Goals) | Non-UI |
| 010-files-app-FR-072 | Site-check `files` part and its test | Non-UI |

## Dependencies, Skills & Abstractions

| Item | Kind | Reason | Simpler alternative rejected because | Vendor-maintained |
|------|------|--------|--------------------------------------|-------------------|
| Shared file store | abstraction | One copy of the visitor's files per page that every app reads and changes, kept and shared with tabs (R3, R4) | Each app with its own storage code: bigger `os` script, and nothing to share without storage | - |
| Files' and the picker's bundles, with a React shim | abstraction | FR-006 and the `os` budget (R1, R2) | Everything in the `os` script breaks both; a bundle with its own React doubles React and splits focus | - |
| `kinds.ts` | abstraction | One rule for a file's kind and where it opens, for Files and the Terminal's `open` (R9, R11) | Two copies would drift | - |
| Base comparison in the Terminal session | abstraction | Last write wins between the shell worker and the page (R6) | Taking the worker's whole answer would undo a change Files made while a line ran | - |

## Project Structure

### Documentation (this feature)

```text
specs/010-files-app/
├── spec.md
├── checklists/requirements.md
├── design/              # Wireframes, Penpot exports, README, review.md (signed)
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/{files-store,files-app,terminal,playground,site}.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
packages/
├── os-core/src/{types,reducer,geometry}.ts   # `files` in ViewId; Files' window metrics and placement
├── tokens/penpot/tokens.json                 # The design's new tokens (R19), token output regenerated
└── web/
    ├── scripts/
    │   ├── build-site.ts                     # Builds and places the two bundles and specs-<hash>.json; checks (contracts/site.md)
    │   └── spec-list.ts                      # Reads each spec's text with the list
    ├── src/
    │   ├── files/                            # In the os script
    │   │   ├── store.ts, keep.ts             # The shared files and their keeping (R3 to R5)
    │   │   ├── names.ts, kinds.ts            # Shared rules (R8, R9, R11); kinds.ts also in the worker and bundles
    │   ├── apps/
    │   │   ├── index.ts                      # APPS gains filesApp; AppOs.open(view, target)
    │   │   ├── files/
    │   │   │   ├── app.tsx, FilesIcon.tsx, loader.tsx   # In the os script
    │   │   │   ├── host-react.ts             # The shim the bundles' React imports resolve to
    │   │   │   ├── bundle.tsx                # Files' bundle entry: mount()
    │   │   │   ├── picker.tsx                # The picker bundle's entry: mount()
    │   │   │   ├── view.ts                   # Files' view state (data-model.md Files view)
    │   │   │   ├── Files.tsx, List.tsx, Place.tsx, Preview.tsx, Editor.tsx, Dialogs.tsx, Notice.tsx, Actions.tsx, SaveAs.tsx, StatusBar.tsx
    │   │   │   ├── files-text.ts             # Words only the bundles show
    │   │   │   └── files.css
    │   │   ├── cv/                           # The open target: scroll, focus, announce (R11)
    │   │   ├── terminal/
    │   │   │   ├── session.ts, shell-client.ts   # Sync with the store, base comparison, close and reset (R6)
    │   │   │   ├── engine/commands.ts         # `open files` and paths (FR-041)
    │   │   │   ├── shell/{fs,protocol,worker,adapter}.ts # `files` message, times
    │   │   │   └── program/{host,messages}.ts, program/runtime/files.ts # Changes both ways (R7)
    │   │   └── playground/
    │   │       ├── app.tsx, controller.ts, session.ts, kept.ts, keys.ts # Open, Save, Save As, title, kept path (R14)
    │   ├── pages/ShellPage.tsx               # data-files, data-files-style, data-picker, data-picker-style, data-spec-text
    │   ├── os/Os.tsx, metrics.ts             # open with a target; Files' metrics
    │   └── site-text.ts                      # The words the os script shows
    └── test/
        ├── files/                            # Browser tests
        │   └── unit/                         # Fast tests, added to FAST_TEST_GLOBS
        ├── terminal/{open-path,shared-files}.test.ts
        └── playground/files.test.ts
tools/
├── site-check/src/parts/files.ts             # FR-072
├── site-check/src/parts/{offline,accessibility,keyboard,lighthouse}.ts, shell-states.ts # Files' states
└── traceability/src/files.ts                 # The new fast directory
specs/{005-os-shell,006-terminal,008-typescript-playground,009-terminal-node}/spec.md # Amendments (R18)
docs/vision.md                                 # "What the site remembers", the planned order
```

**Structure Decision**: Files is an app beside the Terminal and the Playground. The visitor's files
are app-level state shared by apps in both shells, so they sit in `packages/web/src/files/` as the
Terminal's file system sits in its app, not in `os-core`, which holds window and shell behavior.
Everything Files shows lives in its bundle; the `os` script keeps the store, the declaration and the
loader.

## Revision 2026-12-10: Playground file windows

The spec's Session 2026-12-10 replaces "the Playground holds one open file" with a window per file
(FR-050 to FR-057), amends 005 FR-012 and its assumption "One window per app" (FR-060), and changes
008's FR-019 and FR-080 amendments (FR-062). Decisions for the build:

- **Shell (`os-core`)**: `WindowState` gains an `id`. A one-window app's window keeps its view id as
  its id, so every existing selector, data attribute, focus target and test still holds; a file
  window's id is `playground:<path>`. `focused`, `Session`, `FocusTarget` and `specs` key on the
  window id. `AppDeclaration` gains an optional `documents` flag; only the Playground sets it. The
  dock item activates the app's own window (id = view id), opening it if closed (amended FR-012).
  A new file window cascades from the front Playground window by `playgroundOffset`. The window
  cycle shortcut (005 FR-026), minimize, maximize and close work on window ids unchanged. Mobile
  is untouched: `mobile.open` stays a view id, and the Playground isn't a phone app.
- **`os` budget**: the owner allows up to 1,024 B gzipped more than `OS_BUDGET`'s 154,378 B
  (Session 2026-12-10). Raise it once, to the measured size plus at most the margin the last
  raise used, and record the size, the new budget and this session in `build-site.ts`'s comment.
  Session 2026-12-14 raised the cap by another
  1,024 B, to 156,426 B, after the file windows' least `os` side measured 155,451 B; set
  `OS_BUDGET` to the measured size plus the same margin. Past 156,426 B the task stops `BLOCKED:`
  for the owner. Session 2026-12-15 changed the measure (`osScriptSize` cuts the CV's literal out of
  the script, so no CV moves it) and re-based the budget on it: 156,477 B on the real CV at
  `da2783a` plus the 172 B of headroom the cap had, 156,649 B, then 156,700 B because the shell's twelve-apps grid test (005 FR-045) builds eight more apps and measures 156,666 B. Past that the task stops `BLOCKED:`.
- **Playground instances**: the controller, session store, file picker state and title move from
  module singletons to one instance per window, created when the window opens and disposed when
  it closes. Monaco and the TypeScript worker load once and are shared; each window has its own
  model. FR-057 needs each window checked as its own program: keep a window's model from seeing
  the others' top-level declarations (research must settle how, such as forcing module detection
  or giving the worker only the checked window's model) and add a test that a `const x` in one
  window is not a redeclaration in another. Settings stay one shared store (FR-057). Runs are per
  window: each run gets its own sandbox, and Stop stops that window's run.
- **Kept state** (`cv-playground`): format 2 is `{ format: 2, code, options, drafts }`, where
  `drafts` maps a file's path to its unsaved text (FR-053). Format 1's `file` and `code` are read
  once: when `file` is set, `code` becomes that file's draft if it differs from the file, and the
  plain Playground starts from the starting code. A draft of a file that no longer exists is
  dropped when the Playground next reads the files (FR-053). Saving, discarding or Reset my files
  removes drafts as FR-055 and FR-056 set. A failed write is handled as 008 handles one today.
- **Opening**: Files' code files, the Terminal's `open <path>` and Open all go through one
  `openFile(path)` that focuses an open window, refuses past 5 windows with the site text message,
  or opens a new window with the target (research R11's `sendTarget`, now per window id).
- **Design**: the Penpot page and `design/wireframes.md` gain the plain Playground beside two
  file windows, the dock with them, the close question and the too-many-windows message, as the
  spec's Design checklist lists; exports and a `review.md` entry go to the owner before any UI
  task that shows them (Constitution II).

## Open for the owner

None. The 1 MB race (FR-023, research R15) is settled by Session 2026-12-10: a brief overshoot is
accepted, and later writes are refused until the total is back under 1 MB.

## Complexity Tracking

None: every principle passes.
