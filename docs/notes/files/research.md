# Research: Files

Measurements are from a build of `f43190b` on 2026-12-09 (`npm run build`, Node 26). Paths are under
`packages/web/` unless they say otherwise.

## R1: Where Files' code lives

- **Decision**: Files' interface is a bundle of its own, `assets/files-<hash>.js` with
  `assets/files-<hash>.css`, built as one ES module file, as the Terminal's programs builds `program-<hash>.js` (terminal-node research R13).
  The `os` script holds only Files' declaration (name, icon, menu items, shells) and a loader: on the
  first open, the app's content imports the bundle by the address in `data-files` on `#os`, adds its
  style sheet, and renders the component the bundle returns. The bundle doesn't carry React. Its
  `react` and `react/jsx-runtime` imports resolve, in its build only, to a shim of live bindings that
  the loader fills from the `os` script's own React before the bundle renders anything, so there is
  one React, one root and one set of hooks ([contracts/files-app.md](contracts/files-app.md) The
  bundle).
- **Rationale**: FILES-006 says nothing of Files loads before it is first opened, and the `os` script
  has little room: **147,224 bytes gzipped without the CV's text against a budget of 154,378, leaving
  7,154 bytes** (TERM-070, as `checkScripts` measures it). Files' list, preview, editor, dialogs,
  notices and the phone's Actions sheet would take more than that alone. The service worker's install
  fetches the bundle with the rest of `assets/` on the first visit, which is how Files works offline
  (FILES-070); the page requests nothing of it before Files opens, the reading of "loads" terminal-node research R13
  correction set.
- **What stays in the `os` script** (estimated, gzipped): the shared file system and its keeping
  (R3, R4), about 2.5 KB; Files' declaration, icon and loader, about 0.8 KB; the Terminal's sync and
  `open` effects (R6, R11), about 0.6 KB; the Playground's open file, title, menu items and kept path
  (R14), about 1.5 KB; the CV app's target (R11), about 0.3 KB; their words, about 0.5 KB. About
  6.2 KB of the 7,154. If the build's check fails, the Playground's file logic moves into the picker
  bundle (R2) first; raising the budget is the owner's call, as in the Terminal's programs.
- **Alternatives considered**: Files in the `os` script, which breaks FILES-006 and the budget. A bundle
  with its own React and its own root: about 60 KB more to fetch, two React trees with separate focus
  and context, and the shell's window and focus code couldn't reach inside it. `import()` of a chunk
  from the `os` entry: the build refuses a second `os` file, because a chunk could be gone from the
  cache after an update (SHELL-053); a computed address, as the engine and the program bundle use,
  stays in the version's own precache.

## R2: The Playground's file dialogs

- **Decision**: a second bundle, `assets/picker-<hash>.js` with its style sheet, holds the
  Playground's Open and Save As dialogs (FILES-051, FILES-052) and is loaded the first time either is
  used, through the same loader and shim as R1, with its address in `data-picker`. It shares source
  with Files (the folder list, the name rules, the place), compiled into each bundle.
- **Rationale**: the dialogs need the folder list and the name field, which are Files' code; putting
  them in Files' bundle would load Files before it is opened, against FILES-006's words. Two builds of a
  few kilobytes each cost seconds at build time and nothing in the `os` budget.
- **Alternatives considered**: the dialogs in Files' bundle (FILES-006); in the `os` script (budget); in
  the Playground's engine (it is Monaco, stored in its own `playground-<hash>` cache and not
  precached, so the dialogs would be offline only after a desktop Playground visit).

## R3: One shared file system per page

- **Decision**: the page holds one store of the visitor's files in the home folder,
  `src/files/store.ts`, in the `os` script, outside React, read with `useSyncExternalStore` as the
  Terminal's and the Playground's sessions are. Files, the Playground and the Terminal's session use
  it directly; the shell worker and a running program are its clients, kept in step by messages (R6,
  R7). The site's own files are not in it: every reader builds them from the CV and the spec list
  (R9). `/tmp` is not in it: it stays in the shell worker and the Terminal session's snapshot, emptied
  each time the Terminal opens (FILES-020). The store does nothing until its first reader asks: no
  storage is read at first load (FILES-006).
- **Rationale**: the Terminal already keeps the visitor's files in the page for a restarted worker
  (terminal research R26); making that copy the one store, kept and shared, changes the least. One store per page
  gives FILES-024's "at once" for Files and the Playground for free, and a single order of changes inside
  the page.
- **Alternatives considered**: the shell worker as the owner: Files would have to start just-bash
  (the shell worker is the site's largest script after the engine) to list a folder, and the Terminal
  would load whenever Files opens. Each app reading and writing storage on its own, joined by a
  `BroadcastChannel`: every app would need the storage code, and in a browser that can't keep files
  (FILES-022) apps in the same page would have nothing to share through.

## R4: Keeping the files

- **Decision**: `localStorage`, one key per entry, `cv-files:<path>` with the path absolute under
  `/home/guest`, holding JSON `{ "format": 1, "kind": "file" | "folder", "time": <ms>, "text"?:
  string, "binary"?: true }` ([data-model.md](data-model.md) Kept entry). A change writes only the keys
  of the entries it touches; a rename or delete of a folder writes each key under it and removes the
  old ones. Every `setItem` is whole or not at all, which gives FILES-025's "kept whole". When a write
  throws (storage off, a sandbox, full), the store puts back the keys that change already wrote,
  stops writing for the visit, keeps going in memory and shows FILES-022's notice; what is kept stays the
  last whole state. A key that doesn't parse, has another `format` or holds a path outside home makes
  the kept files unreadable (FILES-028): the store starts empty in memory, writes nothing until the
  visitor resets, and Files shows D15. Reset removes every `cv-files:` key (FILES-026).
- **Rationale**: the Playground already keeps its code in `localStorage` (playground research R15), so the site keeps
  one kind of storage. It is synchronous, so the store is ready the moment it is first read, with no
  loading state anywhere. Its `storage` event gives the cross-tab sync of R5 with no more code. The
  visitor's 1 MB of UTF-8 (FILES-023) is at most about 2 MB of UTF-16 with JSON's escapes, inside the
  5 MB every main browser gives an origin, beside the Playground's code.
- **Alternatives considered**: IndexedDB: asynchronous, so every reader would wait for it; more code
  in the `os` script; and no change event across tabs, so a `BroadcastChannel` too. One key for all
  files: each change would rewrite up to 2 MB, and two tabs changing different files would lose one
  of the changes. The Origin Private File System: no change events, and Safari's support for writing
  from the page is recent.

## R5: Other tabs

- **Decision**: the store listens to `storage` events for `cv-files:` keys: a new value replaces the
  entry, a removed key removes it, and a cleared storage empties the store. Subscribers are told at
  once, so an open Files view in another tab updates well within FILES-025's 2 seconds. The shell worker
  and a running program in that tab get the change at their next request (R6, R7). When two tabs
  change the same file, the one whose `setItem` ran last is what every tab ends with: storage holds
  it, and each tab applies every event in the order storage reports them.
- **Rationale**: the browser does the work, in all three engines, and the store applies values, not
  operations, so tabs converge on what storage holds.
- **Alternatives considered**: a `BroadcastChannel` with operations: tabs applying each other's
  operations in different orders could disagree on the result; with values, they can't.

## R6: The Terminal on the shared files

- **Decision**:
  - The shell worker still holds its own `TerminalFs` (terminal research R28). A new message, `files`, replaces
    the visitor's files under home with the store's, keeps `/tmp`, and sets each entry's time
    ([contracts/terminal.md](contracts/terminal.md) Worker messages). The session sends it before a
    `run`, `complete`, `write` or program whenever the store's version differs from the one the
    worker last had. A restarted worker gets `restore` with the store's home and the session's
    `/tmp`.
  - The worker's answers that carry files (`result`, `wrote`, `applied`) are compared with what the
    worker had before that request, its **base**, and only the differences under home go to the
    store, as one change. So a file Files saved while a line ran is never undone by that line's
    answer: the line's own changes land on top of it, last write wins.
  - `VisitorFiles` gains `times`, each entry's last change in milliseconds, so `ls -l` and Files show
    the same time.
  - Closing the Terminal resets its worker as before (TERM-021) but no longer touches the store:
    the next open syncs the store's files into a fresh worker, with an empty `/tmp`. The session's
    `/tmp` snapshot is emptied on close.
  - Files' Reset my files empties the store and sends the worker `files` with nothing and `/tmp`
    emptied, keeping the Terminal's output, history, variables and working folder; a working folder
    that no longer exists falls back to home as `cd` would leave it (FILES-026).
- **Rationale**: the worker keeps its fast synchronous file system and its tests; the page decides
  what is shared. Comparing with the base is what makes "last write wins" hold inside one page.
- **Alternatives considered**: sending the worker each change as it happens: the worker handles one
  message at a time behind a running line, so the change would wait anyway, and the message would
  need its own merge with what the line is doing.

## R7: Programs on the shared files

- **Decision**: a program's file view (terminal-node research R10) keeps working on a snapshot, and two messages join it
  to the store: `files` from the page carries the store's changes made while it runs, which the
  runtime applies at once so the program's next read sees them (FILES-024); and the runtime sends its
  own changes with its output batches (terminal-node research R7), so the store, and Files, have them as they happen,
  not only at the end. At the end the session syncs the shell worker from the store, replacing the Terminal's programs'
  `apply` of the whole list. A program ended by closing the Terminal has its changes under home kept,
  as FILES-030 of the Terminal's programs asks of a stopped program now that home outlasts the Terminal; changes under `/tmp`
  go with it. Leaving the page ends it with nothing more sent. Reset my files while a program runs
  sends it `files` with every visitor's entry removed, so it goes on with the emptied files and keeps
  nothing it wrote before.
- **Rationale**: FILES-024 says every app sees a change at its next read and an open Files view at once;
  the Terminal's programs' apply-at-the-end would leave Files behind a long-running program. Within one output batch
  (terminal-node research R7's pacing), a program and Files writing the same path at the same moment can leave the
  program's own view holding its write while the store holds Files'. The store is the shared truth
  and the program sees the store's value at its next change from it.
- **Alternatives considered**: keeping the Terminal's programs' apply-at-the-end: simpler, but Files would show a
  program's file only when it ends, which FILES-024 doesn't allow.

## R8: Names

- **Decision**: one module, `src/files/names.ts`, used by the store, Files, the picker and the
  Playground, holds:
  - **Refusal** (FILES-033): empty, `.` or `..`, holding `/`, more than 255 characters (UTF-16 code
    units, as the Terminal's `ls` counts them), or taken. **Taken** is matched as TERM-045 matches:
    a name that equals a visitor's entry in that folder exactly, or folds (no accents, lower case, the
    Terminal's `folded`) to a site entry there. The NUL character is also refused, with the `/`
    message, since no Linux name can hold it.
  - **New names** (FILES-030): `untitled` and `untitled folder`, then `untitled-2`, `untitled folder-2`
    and so on, the first free.
  - **Order** (FILES-002): the site's entries in the tree's order, then the visitor's in the Terminal's
    `sort()`, code unit order, which is what `TerminalFs.ordered` uses.
  - **A name a new site version takes** (FILES-027): at the store's first read, each kept entry directly
    in home whose name folds to a site entry's (the only folder the site and the visitor share; the
    site's folders are protected) moves, with everything under it, to the first free name with `-2`,
    `-3` before its extension. The extension is from the last `.` that isn't the name's first
    character (`talks.md` → `talks-2.md`, `.env` → `.env-2`). The moves are kept, and
    `cv-files-renamed` records them until Files has shown D14 once.
- **Rationale**: one rule for every app that names files, the Terminal's own folding, and no
  shadowing.

## R9: The site's files in Files

- **Decision**: Files' bundle builds the home folder's site entries with the Terminal's own
  `buildFileSystem` (terminal research R9), from the CV document and site data the shell already passes every app
  and the spec list from `virtual:cv-spec-list`, so its names and order can't differ from `ls` (FILES-002).
  `cat`'s text for `readme` comes from the same block builders and `blockText`. A file's **kind**
  (data-model.md File kind) comes from one pure function, `src/files/kinds.ts`, that the shell worker
  uses for `open` too: a folder; `cv.json` and the files of CV sections and entries, `cv`; the files of
  `specs`, `spec`; a name ending in `.ts`, `.mts`, `.cts`, `.js`, `.mjs` or `.cjs`, `code`; anything
  else, `text`, `readme` included.
- **Rationale**: FILES-005: names come from the file system, text from the CV
  document, nothing typed twice. The tree builder and block builders are bundled into Files' bundle,
  not the `os` script.

## R10: The specs' full text

- **Decision**: the build writes `assets/specs-<hash>.json`, `{ "<area>.md": "<the spec's text>" }` for
  every spec in the spec list, read from the same files in the same pass as the list, and fails when a
  listed spec's text is empty or unreadable (FILES-014). `#os` names it in `data-spec-text`. It is
  precached with `assets/`, so it reads offline after one visit, and Files fetches it the first time a
  spec's file opens in a visit, never at first load. **At `f43190b` the specs are 574,865 bytes, or
  167,855 at `gzip -9`**; the service worker's install fetches that much more on the first visit,
  after the page has loaded. The preview shows the text in a `<pre>`, as text.
- **Rationale**: the install already fetches
  the requirement data (395,496 bytes) the same way (inspector research R9). Reading the specs in the same pass as the
  list is what makes "a listed spec without text" impossible to build.
- **Alternatives considered**: the text inside Files' bundle: every Files open would parse half a
  megabyte of text it may not show. Linking to the repository only: the owner chose the full text
  offline.

## R11: Opening files in their apps

- **Decision**:
  - **Targets**: `src/files/kinds.ts` also gives a file's **open target** (data-model.md Open target):
    a folder → Files at it; `cv` → the CV app at its section (the section's `id`), or the entry's
    index in that section, or the start for `cv.json`; `code` on desktop → the Playground with the
    path; anything else, and `code` on a phone → Files' preview of the path.
  - **The CV app** takes a target through a small module beside it: on open it scrolls the section or
    the entry into view, focuses its heading (with `tabindex="-1"`, added only while focused) and
    announces it through the shell's announcer (FILES-011). Entries are found by their index among the
    section's entries, which is the order the tree names them in.
  - **The shell**: `AppOs.open` takes `files` and a target, `open(view, target?)`, and the effect
    `{ kind: 'open', view, target? }` carries it from the Terminal. Files' own target is a path; the
    Playground's is a path; the CV's is a section and index.
  - **The Terminal's `open`** (FILES-041): an app name it accepts (`cv`, `playground`, `about`,
    `files`) wins; any other single word is a path, resolved in the worker against its `TerminalFs`
    from the working folder, so `open .`, `open ./about` and `open ~/notes/todo.txt` work, and a
    missing path prints TERM-048's reply and the list of names. A path outside home, `/tmp`
    included, gets the reply an unknown name gets today, the list of names `open` accepts: Files
    shows nothing outside home (FILES-003), and the spec's Design section adds no new Terminal text. The
    spec doesn't name this case; the owner can ask for another reply.
- **Rationale**: one rule for every way a file opens; the CV app's change is a few lines.

## R12: The editor in Files

- **Decision**: a plain `<textarea>` in the preview, JetBrains Mono as the design sets, with
  `spellcheck="false"`, `autocapitalize="off"` and `wrap="soft"`. Tab is not caught, so it moves focus
  on (FILES-015, SHELL-030). Save is a button and, while focus is in the preview, `Cmd+S` or `Ctrl+S`
  (R13). The draft lives in Files' view state only, never in storage (FILES-016). The preview compares
  the draft with the file's text to show `Saved` or `● Unsaved changes`. When the store changes the
  open file: no unsaved changes, the editor takes the new text; unsaved changes, it keeps the draft
  and shows D12, whose "Show their version" replaces the draft after the unsaved question (FILES-017). A
  rename follows the file by its path change in the store's change record; a deletion or reset keeps
  the draft with no file and shows D11, and Save then opens a name-and-folder dialog, the picker's
  Save As compiled into Files' bundle, refusing names and site folders (FILES-017, FILES-033, FILES-034). The
  unsaved question (D09) shows before opening another entry, going up, going home, closing the
  preview or closing Files; closing the window waits for it through the app's `onClose` guard
  ([contracts/files-app.md](contracts/files-app.md)).
- **Rationale**: the owner chose a plain editor; a `textarea` gives selection, copy,
  undo, screen reader support and the phone's keyboard with no code.
- **Alternatives considered**: Monaco or a `contenteditable`: far larger, and FILES-015 asks for plain
  text.

## R13: Keys

- **Decision**: Files' keys work only while focus is in the element they act on, which SHELL-029
  allows without a modifier, and none uses the shell's `Alt+Shift` letters (FILES-007):

  | Where | Key | Does |
  |-------|-----|------|
  | The list | Up, Down, Home, End | Move the selection |
  | The list | Enter | Open |
  | The list | F2 | Rename a visitor's entry |
  | The list | Delete; also Cmd+Backspace on a Mac | Delete, after the dialog |
  | The list | Backspace; Alt+Up, or Cmd+Up on a Mac | Up |
  | The name field | Enter, Escape | Confirm, keep the old name |
  | The preview | Cmd+S on a Mac, else Ctrl+S | Save |
  | Dialogs | Escape | The safe button's answer |

  New Folder, New File, Home and Reset my files have no key: D16's `Option+Shift+N` for New Folder is
  the shell's next-window shortcut (SHELL-025), and there's no other free shell letter worth taking.
  The menu shows F2, Delete and the Up key beside their items. In the Playground (FILES-050), Open is
  `Cmd+O`/`Ctrl+O`, Save `Cmd+S`/`Ctrl+S` and Save As `Shift+Cmd+S`/`Ctrl+Shift+S`, VS Code's keys,
  bound in the editor and in the Playground's window, and added to its list of keys (PLAY-085).
- **Open probe**: whether Firefox keeps `Ctrl+Shift+S` (its screenshot key) from pages. The
  three-engine run tries each Playground key; a key a browser keeps gets the next row in the Playground's
  "browser" list and another key, picked then by PLAY-084's rule and shown in the list.
- **Rationale**: WCAG 2.1.4 through SHELL-029, and the wireframe's accessibility notes, which leave
  the exact keys open. Enter opens, as FILES-035 says; D16's "Rename Enter" becomes F2.

## R14: The Playground's files

- **Decision**:
  - The Playground's session gains `file: { path, saved } | null`, the open file and the text it held
    when last opened or saved, and `fileNotice` for FILES-054's messages. **Unsaved** is the editor's
    text differing from `saved`.
  - `WindowTitle` shows `~/fizzbuzz.ts`, then ` · Unsaved changes` while unsaved, or the app's name
    with no file (FILES-051, FILES-053).
  - The menu gains Open…, Save and Save As… before Examples, as D17 places them. Open and Save As load
    the picker (R2). Save with no file or a site file acts as Save As (FILES-052).
  - Kept code (playground research R15) gains `file`, the path, in the same `format: 1` record, which ignores fields
    it doesn't know, so an older page reads a newer record. On reload the code is the kept code; if
    the file still exists, `saved` is its text, so unsaved changes show as unsaved (FILES-053); if it is
    gone, the editor shows FILES-054's deleted message.
  - The store's change record says when the open file changed, moved or went (FILES-054), as in R12.
  - Before Open, an Example, a shared link or Reset replaces unsaved text, the D20 question shows
    (FILES-055). A shared link opens with no file; Reset closes the file without writing it (FILES-056).
  - Opening a code file from Files or the Terminal brings the Playground to the front and runs the
    same Open path, with the question first when unsaved.
- **Rationale**: the least added to the Playground's session and kept record; FILES-057 keeps compiling and running
  to the one file.
- **Superseded in part 2026-12-14** (R20): the kept record no longer holds `file` and no file reopens on reload; it is
  format 2, the plain Playground's code and each file's unsaved text by its path. The session's
  `file` and title are now each window's own.

## R15: The space

- **Decision**: the store counts the bytes of the visitor's files under home as UTF-8 (a binary file
  its bytes) and the session adds `/tmp`'s from its snapshot, so every app checks the same 1 MB as
  TERM-073 (FILES-023). Files and the Playground refuse a change that would pass it before writing
  anything. The shell worker and a program check against their synced view, as today. Two writers
  that change files at the same moment, in two tabs or a program and Files, can each pass their check;
  the total then passes 1 MB by at most those writes, and every later write anywhere is refused until
  it is back under. The status bar shows `[x] of 1 MB used`, in KB with no decimals and B under 1 KB.
- **Rationale**: one count, the Terminal's; a cross-writer lock would need a lock across tabs and
  workers for a case two people can't cause by hand.

## R16: Access

- **Decision**: the list is a `listbox` of `option`s with `aria-activedescendant`, one Tab stop, the
  name, kind and "read only" in each option's text (FILES-036). The place is a `nav` of path buttons.
  Folder opens, creations, renames, deletes, saves and resets are announced through the shell's
  announcer, with the counts FILES-036 asks for. After a rename focus stays on the entry; after a
  delete it moves to the next, or the one before (FILES-036). Dialogs are `role="dialog"` inside Files'
  window, with focus on the safe button and Escape for it, and never trap focus (SHELL-030). On a
  phone, Actions is a menu button whose items are 44 px rows; no swipe, long press or drag
  (FILES-037). Rows and names wrap; a name that is shortened has its full text in the option's
  accessible name and in a `title` (FILES-038). With reduced motion nothing animates.
- **Rationale**: the WAI-ARIA list box pattern is what the wireframe's notes describe and what screen
  readers announce well.

## R17: Checks

- **Decision**:
  - Fast tests (Vitest, no browser) for the store, keeping, names, kinds and the Terminal session's
    sync, in `test/files/unit/`, which joins `FAST_TEST_GLOBS`.
  - Browser tests (Playwright, the slow set) in `test/files/` for Files in both shells, the Playground's
    files in `test/playground/`, and the Terminal's `open` and sync in `test/terminal/`.
  - A new site-check part, `files` (`tools/site-check/src/parts/files.ts`), for FILES-072's round trip,
    across a reload and a reset.
  - The `offline` part gains Files' FILES-070 steps in each shell. The `accessibility` and `keyboard`
    parts gain Files' states (home, a folder, the preview, the editor, each dialog) at phone and
    desktop widths (FILES-071). Lighthouse's root runs stay as they are, and Files adds a snapshot run
    with Files open on each profile, through `lighthouse`'s own `snapshot` API, for the categories a
    snapshot measures (FILES-071).
  - A build check: Files' and the picker's bundles are one file each with no import, and nothing of
    them, nor the spec text, is requested at first load (FILES-006).
- **Rationale**: the existing parts already hold the shell's states and their readers; Files adds
  states rather than new machinery.

## R18: What changes in the other specs

- **Decision**: in this feature's pull request, these change: the shell's "Nothing is remembered between visits" and
  one window per app (SHELL-012); what closing the Terminal clears, where its files are kept and what
  `open` takes (TERM-014, TERM-021, TERM-022, TERM-073); what the Playground keeps and resets
  (PLAY-019, PLAY-080); and that a program's files last only for the visit. terminal-node research R10's
  correction ("a program ended by `close` applies nothing") is overturned by R7 and noted there.
  `docs/vision.md`'s "What the site remembers" and its planned order are updated once Files ships.

## R19: Tokens and metrics

- **Decision**: the design's proposed tokens ([design/files/README.md](../../../design/files/README.md#proposed-tokens)) are
  added to `packages/tokens/penpot/tokens.json` by hand, in Penpot's form, and the token output regenerated. os-core's `Metrics` gains
  `filesWidth`, `filesHeight`, `filesMargin` and `filesOffset`, built from them as the Playground's
  are, and its `ViewId` gains `files`.

## R20: A Playground per window

- **Decision**:
  - Each Playground window has its own instance, `createPlayground(uri?)` in `controller.ts`: its
    session store, engine, checker, runner (`createRunner`, its own sandbox, logs and stuck popup),
    messages, editor view and picker. `plain`, with no `uri`, is the dock's window, holds the kept
    plain code and opens shared links (FILES-056). The window's content provides its instance through
    the `Here` context; `useSession` reads that store.
  - Shared by every window: the engine's module, downloaded once (the loader's states go to each
    window waiting for it, and a close aborts the download only when no other window waits), the
    options (FILES-057: a change goes to every window's session and engine), whether storage keeps,
    and the kept record (each window holds its text to its place: its file's draft, the plain code,
    or nothing for a file's window whose file went).
  - The engine (api 3) makes one model per `uri` on the one Monaco and TypeScript worker, and
    registers its providers once. Every model is checked as a module (`moduleDetection: force`,
    set after the visitor's options so none can undo it), so a top-level `const x` in one window is
    no redeclaration in another; without it the worker sees every open model as one global scope
    (`test/playground/windows.test.ts` fails with 2451).
  - The picker bundle mounts once a page and gives each window its own file rules for its link.
  - The instance's keys are one or two letters, as `PickerLink`'s are: property names survive
    minification, and the full names cost about 175 B gzipped of the `os` budget.
- **Rationale**: the least that gives each window its own program and run while one download and
  one worker serve them all. Only the checked window's model handed to the worker was the
  alternative; module detection needs no change to the worker and keeps hover and go-to-definition
  within each file.
- **Budget**: the `os` script measured 154,806 B before and 155,278 B after, of 155,402.
