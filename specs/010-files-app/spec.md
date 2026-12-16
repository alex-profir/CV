# Feature Specification: Files

**Feature Branch**: `010-files-app`

**Created**: 2026-12-09

**Status**: Approved

**Revised**: 2026-12-10 (Session 2026-12-10): the Playground opens each file in a window of its
own, FR-022's private-window notice and FR-023's brief overshoot. Approved by the owner 2026-12-10,
with a budget of up to 1 KB gzipped more for the `os` script for the shell's windows, raised
to 2 KB by Session 2026-12-14.

**Amended**: 2026-12-16 by 012-settings: the Playground's windows come back on a reload or a later
visit (FR-053, User Story 4 scenario 5; see Clarifications, Session 2026-12-16). Approved by the
owner in advance for the unattended run of 2026-12-15, reviewed afterwards (Constitution XI,
012-settings FR-082).

<!--
  Status moves from Draft to Approved only when the project owner approves the spec.
  No code is written for this feature before then (Constitution I).
-->

**Input**: User description:

> Files: an app in both shells (desktop OS shell and phone home screen) that browses the site's
> files. It shows the CV laid out as files, the specs, and the visitor's own files, and opens each
> one in its app. The visitor can create, rename and delete their own files; these are kept only in
> their browser, on their device, and can be reset. The Terminal moves onto the same shared file
> system, so a file made in Files shows in the Terminal and the other way round. The TypeScript
> playground can save and open code as files. Works offline. Follows docs/vision.md ('Files', first
> in the planned order) and the constitution; the spec amends 005, 006 and 008 where they say the
> shell or Terminal remember nothing or have no shared file system.

## Clarifications

### Session 2026-12-09

- Q: When a spec is opened in Files, does it show only its entry and repository link, or its full
  text kept with the site for offline reading? → A: Its full text, published into the site at
  build and kept for offline reading (FR-014).
- Q: Does Files' preview edit the text of the visitor's own non-code files, or only show them? →
  A: It edits them, with a plain text editor and Save (FR-015 to FR-017).

### Session 2026-12-10

- Q: Browsers give no reliable sign of a private window, which keeps site storage but drops it when
  the window closes. Does Files promise its "won't be kept" notice there? → A: No. The notice is
  promised only when storage is off, full or refuses a write (FR-022, User Story 2 scenario 7).
- Q: Two writers at the same moment, such as two tabs or a program and Files, can each pass the
  1 MB check and leave the total just over it. Is that allowed? → A: Yes, briefly: every later
  write that adds to the total is then refused until it is back under 1 MB (FR-023, Edge Cases).
- Q: How does a visitor leave a file they opened in the Playground and go back to plain code? →
  A: The Playground stays a scratch pad, and each file opens in a Playground window of its own,
  as in a desktop OS; closing that window closes the file (FR-050 to FR-057, User Story 4).
- Q: What does Save As do in the scratch Playground? → A: The window becomes the file's window;
  the dock then opens a new scratch Playground (FR-052).
- Q: After a reload, which Playground windows come back? → A: Those that were open, as
  012-settings keeps the windows (its FR-075); each file's unsaved text is kept and comes back,
  still marked, when the file's window comes back or the file is opened again (FR-053). Amended
  2026-12-16 (012-settings, FR-082): it said "None, as the shell keeps no windows (005); each file's
  unsaved text is kept and comes back, still marked, when the file is opened again (FR-053)."
- Q: May the `os` script grow past its budget for the shell's windows? → A: Yes, by up to 1 KB
  gzipped; the plan records the new budget and why.

### Session 2026-12-14

- Q: The least `os` side of the Playground's file windows measured 155,451 B, 49 B over the cap of
  155,402 B, with some parts not yet counted. May the cap go up? → A: Yes, by another 1 KB
  gzipped, to at most 156,426 B.

### Session 2026-12-15

- Q: The `os` script is measured as its gzip less the CV's gzip, so the measure moves with the CV:
  on the real CV it was 172 B under the cap of 156,426 B, on fixture CVs up to 56 B over. How
  should SC-013 measure it? → A: Independent of the CV: the CV's object literal is cut out of the
  script and the rest is gzipped at `-9`. This amends 006 SC-013 and its Session 2026-11-03. The
  budget is re-based on the new measure, keeping the same 172 B of headroom: 156,477 B on the real
  CV at `da2783a`, so 156,649 B; 156,700 B once the shell's twelve-apps grid test, which builds
  eight apps more, had to fit (the test measures 156,666 B).
- Q: What do the popup and the done message of Reset say in a file's Playground window, where 008's
  words would be untrue (FR-056)? → A: Popup "Reset the settings?" with "The default options come
  back. The code in this window stays as it is."; done message "The options were reset to the
  defaults."; no Undo.
- Q: With 5 Playground windows open the dock still opens a new plain one, and a rename onto a file
  another window holds unsaved shows that window the "was deleted" notice. Fix them? → A: No;
  both are rare. They are accepted and recorded in `docs/backlog.md`.

### Session 2026-12-16 (amended by 012-settings)

- Q: 012-settings brings the open windows back on a reload or a later visit (its FR-075), where
  FR-053 and User Story 4 scenario 5 say no Playground window is open after a reload. Which holds?
  → A: 012's. The plain Playground's and each file's window come back; a file's window shows its
  unsaved text, still marked (FR-053), and a deleted file's window follows FR-054
  (012-settings FR-076, FR-082).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the CV and the specs as files (Priority: P1)

An engineer opens Files from the dock, or a recruiter from the home screen. It opens at the home
folder, the same `~` the Terminal shows: `cv.json`, `about`, `contact`, the `work`, `projects` and
`education` folders, `skills`, `languages`, `interests`, `readme` and the `specs` folder. They open
`work`, then the file for one employer, and the CV app comes to the front at that entry. They go
back, open `specs` and read what each spec is.

**Why this priority**: browsing is the app's reason to exist and the part every visitor sees. It
needs nothing to be stored, so it is a working Files app on its own, and it gives the CV a third
way in for visitors who think in files, without adding a step in front of the CV.

**Independent Test**: at 1440 px wide and at 375 px wide, open Files, confirm the home folder
lists the same entries in the same order as `ls ~` in the Terminal, open each folder, open one
file of each kind and confirm it opens in the app this spec sets.

**Acceptance Scenarios**:

1. **Given** the desktop shell, **When** the visitor activates Files in the dock, **Then** Files
   opens in a window at the home folder, focused, listing the home folder's entries in the order
   the Terminal's `ls` lists them (006 FR-043, FR-073).
2. **Given** the mobile shell, **When** the visitor taps Files on the home screen, **Then** Files
   opens full screen at the home folder.
3. **Given** Files at the home folder, **When** the visitor opens `work` and then an employer's
   file, **Then** the CV app opens, or comes to the front, with that entry in view.
4. **Given** Files in `work`, **When** the visitor goes back up, **Then** Files shows the home
   folder with `work` selected, and the place shown reads `~`.
5. **Given** a file built from the CV or the spec list, **When** the visitor looks at it in Files,
   **Then** it is marked as read only, in text and not by color alone, and Files offers no way to
   rename or delete it.
6. **Given** the visitor opens `specs`, **When** they look at the list, **Then** there is one file
   per feature spec, in numbered order, named as the Terminal names it (006 FR-044).
7. **Given** the visitor opens a spec's file, **When** the preview shows, **Then** it shows the
   spec's number, name, status, count of active requirements and repository link, then its full
   text, read only; **When** the network is off, **Then** it shows the same.

---

### User Story 2 - Make, edit, rename and delete my own files, and keep them (Priority: P2)

An engineer makes a folder `notes` in the home folder, a file in it, types a few lines into it and
saves, renames the file, and deletes an old one. They close the tab. A week later, in the same browser, the folder and its file are
still there. Later they choose Reset my files, confirm, and the home folder is back to the site's
own files.

**Why this priority**: the vision promises that files the visitor makes are kept on their device
and can be reset. It is what makes Files more than a second view of the CV, and Stories 3 and 4
build on it.

**Independent Test**: in Files, create a folder and a file in it, type text into the file and
save, rename the file, delete another file, reload the page and confirm the result is as it was
left; then reset and confirm only the site's files remain.

**Acceptance Scenarios**:

1. **Given** Files at the home folder, **When** the visitor chooses New Folder and names it
   `notes`, **Then** `notes` appears after the site's own entries, in name order, marked as a
   folder.
2. **Given** a visitor's file, **When** the visitor renames it to a name that is free in that
   folder, **Then** it has the new name everywhere at once.
3. **Given** a visitor's folder holding three entries, **When** the visitor chooses Delete,
   **Then** Files asks to confirm, naming the folder and saying it holds 3 items, and on
   confirmation the folder and all it holds are gone.
4. **Given** the visitor's files, **When** they reload the page, close the browser and come back
   on a later visit in the same browser, **Then** the files are there as they were left.
5. **Given** the visitor's files, **When** they choose Reset my files and confirm, **Then** every
   file and folder they made is gone, the site's own files are unchanged, and nothing of theirs is
   kept any more.
6. **Given** a name that is empty, `.`, `..`, holds `/`, is longer than 255 characters or is
   already taken in that folder, **When** the visitor confirms it, **Then** Files says why in
   site text and keeps the name for them to change.
7. **Given** a browser with site storage turned off or full, or one that refuses a write, **When**
   the visitor makes a file, **Then** it is kept while the page stays open, and Files says in site
   text that files won't be kept after the page closes.
8. **Given** a new, empty text file opened in Files, **When** the visitor types text, **Then** the
   preview marks it unsaved; **When** they choose Save, **Then** the file holds the text, the mark
   goes, and Files says it was saved.
9. **Given** a text file with unsaved changes, **When** the visitor opens another file or folder,
   **Then** Files asks whether to save, discard or cancel before it moves.
10. **Given** a text file open in Files with no unsaved changes, **When** it is changed in the
    Terminal, **Then** the preview shows the new text; **When** the visitor has unsaved changes,
    **Then** the preview keeps their text and says the file changed.
11. **Given** a save that would pass the 1 MB space, **When** the visitor chooses Save, **Then**
    Files refuses with a message naming the limit, and the editor keeps its text.
12. **Given** a code file or a file built from the CV or the spec list, **When** it shows in
    Files' preview, **Then** it offers no editing.

---

### User Story 3 - The Terminal and Files share one set of files (Priority: P3)

An engineer runs `echo hi > hello.txt` in the Terminal. Files, open beside it, shows `hello.txt`
at once. They rename it in Files to `greeting.txt`, and `cat greeting.txt` in the Terminal shows
`hi`. They close the Terminal and open it again: the file is still there. They type
`open ~/work`, and Files comes to the front in that folder.

**Why this priority**: the vision says the Terminal works on the same files. Without it there are
two file systems that disagree, which is worse than one. It depends on Story 2's kept files.

**Independent Test**: with Files and the Terminal both open, make, change, rename and delete files
in each and confirm the other shows each change; close and reopen the Terminal and confirm the
visitor's files remain; run `open` with a folder path and a file path and confirm they open as set.

**Acceptance Scenarios**:

1. **Given** Files showing the home folder, **When** the visitor makes a file in the Terminal,
   **Then** Files lists it without being refreshed.
2. **Given** a file made in Files and saved with text, **When** the visitor runs `ls` and `cat`
   on it in the Terminal, **Then** it is listed and shows the same text.
3. **Given** the visitor's files, **When** the visitor closes the Terminal and opens it again,
   **Then** their files in the home folder are still there, and `/tmp`, the output, the command
   history and variables are cleared as before (006 FR-021).
4. **Given** the Terminal, **When** the visitor runs `open files`, **Then** Files opens, or comes
   to the front, at the home folder.
5. **Given** the Terminal in `~/work`, **When** the visitor runs `open .`, **Then** Files shows
   `~/work`; **When** they run `open ./about`, **Then** the file `about` opens in its app (the CV
   app at the basics); **When** they run `open about`, **Then** About this site opens, as before.
6. **Given** a program run with `node` that writes a file (009 FR-029), **When** it ends, **Then**
   Files lists the file.

---

### User Story 4 - Save and open code in the Playground (Priority: P4)

On desktop, an engineer writes TypeScript in the Playground and chooses Save As, naming it
`fizzbuzz.ts` in the home folder. That window becomes the file's window, titled `~/fizzbuzz.ts`.
They edit, and the title marks unsaved changes until they save. In the Terminal they run
`ts-node fizzbuzz.ts`. Later, in Files, they open `fizzbuzz.ts` and `sort.ts`: each opens in a
Playground window of its own, beside the plain Playground, which still holds its own code. They
close `sort.ts`'s window and the file is closed, as a document window closes in a desktop OS.

**Why this priority**: the vision lists it, and it joins the Playground to the rest of the site.
It depends on Stories 2 and 3, and affects one app on one shell.

**Independent Test**: at 1440 px wide, save code from the Playground as a file, change it, save
again, open it and a second file from Files, confirm each has its own window and the plain
Playground keeps its code, close one window, run the file in the Terminal, and confirm each step
shows the same text.

**Acceptance Scenarios**:

1. **Given** code in the plain Playground, **When** the visitor chooses Save As and names it
   `fizzbuzz.ts` in the home folder, **Then** the file holds the editor's text, that window's
   title names `~/fizzbuzz.ts`, and Files and the Terminal list it; **When** they then activate
   the Playground's dock item, **Then** a new plain Playground opens with the starting code.
2. **Given** a file's window with changes, **When** the visitor looks at the title, **Then** it
   shows that there are unsaved changes, and **When** they choose Save, **Then** the file holds the
   new text and the mark goes.
3. **Given** Files on desktop and the plain Playground holding code, **When** the visitor opens a
   `.ts` or `.js` file, **Then** a Playground window of its own opens, in front and focused,
   holding that file, and the plain Playground keeps its code; **When** they open the same file
   again, from Files, the Terminal or Open, **Then** its window comes to the front and no second
   one opens.
4. **Given** a file's window with unsaved changes, **When** the visitor closes it, **Then** the
   Playground asks whether to save, discard or cancel; save and discard close the window and the
   file, cancel leaves both open.
5. **Given** a file's window with unsaved changes, **When** the visitor reloads the page, **Then**
   the file's window comes back showing the unsaved changes, still marked; **When** they close it
   and open that file again, **Then** its window shows them, still marked. Amended 2026-12-16
   (012-settings, FR-082): it said "**Then** no Playground window is open; **When** they open that
   file again, **Then** its window shows the unsaved changes, still marked."
6. **Given** the mobile shell, **When** the visitor opens a `.ts` file in Files, **Then** Files
   shows its text read only, and says it runs in the Playground on desktop or in the Terminal with
   `ts-node`.

---

### User Story 5 - Use Files with a keyboard, a screen reader or touch, offline (Priority: P5)

A keyboard user moves through a folder with the arrow keys, opens entries with Enter, renames one
and deletes another without a pointer. A screen reader user hears where they are, what each entry
is and what each action did. On a phone, every action works with single taps. On a train with no
connection, all of it still works.

**Why this priority**: WCAG 2.2 AA and offline use are constitutional merge gates (VI, VIII). They
refine Stories 1 to 4 rather than adding to them.

**Independent Test**: perform every action of Stories 1 and 2 with the keyboard alone at 1440 px,
with touch alone at 375 px, and with a screen reader in each shell; then, after one online visit,
turn the network off and repeat Story 1, including a spec's full text, and Story 2's create, edit,
rename and delete.

**Acceptance Scenarios**:

1. **Given** Files focused, **When** the visitor uses only the keyboard, **Then** they can move
   between entries, open, go up, create, rename, delete, edit and save a text file, and reset,
   with a visible focus indicator at every step, and can leave the editor with Tab.
2. **Given** a screen reader, **When** the visitor opens a folder, **Then** it announces the
   folder's place and how many entries it holds; **When** they move to an entry, **Then** it
   announces its name, its kind and whether it is read only.
3. **Given** a rename, delete or save, **When** it completes, **Then** a screen reader announces
   what changed, and after a rename or delete focus lands on the renamed entry or the entry after
   the deleted one.
4. **Given** the mobile shell, **When** the visitor uses touch alone, **Then** every action is
   reachable with single taps, with no gesture required.
5. **Given** one complete online visit, **When** the visitor is offline, **Then** Files opens,
   browses, opens files in their apps, reads a spec's full text, and creates, edits, renames and
   deletes the visitor's files.

---

### Edge Cases

- **A file is deleted or renamed elsewhere while open**: in Files' preview, the preview follows a
  rename; a deletion keeps the editor's text, marks it unsaved with no file, and says so, and Save
  then asks for a name and a folder (FR-017). In the Playground, a rename keeps the file open
  under its new name in its window; a deletion keeps the window and its text, marked unsaved with
  no file, and says so; Save then asks for a name and a folder (FR-054).
- **Unsaved text when the page closes or reloads**: Files' editor doesn't keep it (FR-016); the
  file holds what was last saved. The Playground's unsaved text is kept, the plain Playground's
  and each file's, and its windows are not (FR-053).
- **A spec's text is missing from the build**: the build fails, so no listed spec ever opens empty
  (FR-014).
- **The same file changes in another tab**: each tab sees the other's change (FR-025). When both
  change the same file, the last write wins, and no file is ever left half-written.
- **A new site version gives a visitor's name to a site file**, such as a visitor's `talks` folder
  when the CV gains a talks section: the visitor's entry is kept under a new name and Files says
  so once (FR-027). Nothing of theirs is lost and the site's file is never shadowed.
- **Kept files can't be read**, for example after the browser cleared part of the site's data:
  Files says its files couldn't be read and offers Reset my files. The CV and the other apps work
  as before (FR-028).
- **The 1 MB space is full**: Files refuses the change with a message naming the limit, and changes
  nothing; the Terminal and programs give their own errors as before (FR-023).
- **Two writers pass the 1 MB check at the same moment**, such as two tabs, or a program and
  Files: the total can end up just over 1 MB. Every later write that adds to it is then refused,
  as FR-023 sets, until the total is back under 1 MB; nothing already written is lost (Session
  2026-12-10).
- **Files at a folder that is deleted from the Terminal**: Files goes to the nearest folder above
  that still exists and says so.
- **`/tmp`**: it stays the Terminal's scratch space, emptied each time the Terminal opens and never
  kept between visits. Files doesn't show it (FR-003, FR-020).
- **Hidden files** such as `.env` made in the Terminal: Files lists them with the visitor's other
  files, so both apps show the same files.
- **Names that differ only in capitals**: a name taken in a folder is matched as the Terminal
  matches names (006 FR-045), so Files never makes two entries the Terminal can't tell apart.
- **Reset my files while a file's Playground window is open**: the window keeps its text, unsaved
  with no file, and kept unsaved text of other files is dropped. The Playground's own Reset (008
  FR-080) is separate (FR-056).
- **Reset while a program runs in the Terminal**: the program's later writes follow the rules of
  FR-023 and 009 FR-029 on the emptied file system; nothing it wrote before the reset is kept.
- **A long name or many entries**: names wrap or are shortened with the full name available to
  every visitor, including screen reader users, and long folders scroll inside Files, never the
  page, from 320 px wide.
- **The CV document lacks a section**: its file or folder is absent from Files as from the
  Terminal (006 FR-043), and nothing shows empty.
- **A shared Playground link while files are open**: the shared code opens in the plain
  Playground, as 008 sets; the files' windows are left as they are (FR-056).
- **Save As onto a file open in another Playground window**: after the question before replacing
  (FR-052), that other window closes and the saving window becomes the file's; if the other
  window has unsaved changes, Save As is refused and says the file is open with unsaved changes.
- **Too many Playground windows**: opening a file when 5 Playground windows are open opens none
  and says to close one first (FR-050).

## Requirements *(mandatory)*

<!--
  Requirement IDs are permanent (Constitution III): never reuse or renumber them.
  To drop a requirement, keep its line and mark it, e.g.
  "- ~~**FR-004**~~: Removed [DATE] - [reason]".
-->

**Traceability**: Every requirement below MUST be covered by at least one automated test that
references `010-files-app-FR-###`. UI implementing a requirement carries
`data-req="010-files-app-FR-###"` (Constitution III).

### Functional Requirements

**The app**

- **FR-001**: The site MUST offer a Files app that declares both shells, so the dock and the home
  screen show it in the order the approved design sets (005 FR-003). It MUST open, come to the
  front, minimize and close as every app does in each shell (005 FR-012, FR-032 to FR-035), with
  one window on desktop.
- **FR-002**: Files MUST open at the home folder of the site's file system, the one the Terminal
  shows as `~` (006 FR-043, FR-045). It MUST list a folder's entries in the order the Terminal's
  `ls` lists them: the site's own entries in the approved design's order, then the visitor's in
  name order (006 FR-043, FR-073). Folders MUST be told apart from files by more than color.
- **FR-003**: Files MUST show the home folder and everything inside it, and nothing above it. It
  MUST show where the visitor is as the Terminal's prompt shows a path, such as `~/work`, and MUST
  let the visitor open a folder, go up one folder, and go straight to the home folder. Going up
  MUST select the folder just left.
- **FR-004**: Each entry MUST show its name and its kind (folder, CV, spec, code or text), and
  each of the visitor's files its size and when it last changed. Every entry built from the CV
  document or the spec list MUST be marked read only, in text and not by color alone, as `ls -l`
  marks it (006 FR-049).
- **FR-005**: Every word of CV text Files shows MUST come from the CV document, and every name in
  it from the file system, so changing a CV fact takes one edit in the CV document and none in
  Files (Constitution IV). The content check (002) MUST pass over Files with no exception added.
- **FR-006**: Nothing of Files MUST load before the visitor first opens it in a visit, and opening
  the site MUST be no slower with Files added. The CV stays one click or tap away (005 FR-004).
- **FR-007**: Files' shortcuts MUST NOT take over a key the shell's shortcuts use (005 FR-025 to
  FR-029), and MUST follow 005 FR-029's rule for shortcuts.

**Opening files**

- **FR-010**: Opening a folder MUST show it in Files.
- **FR-011**: Opening a file built from a CV section or entry (`about`, `contact`, `skills`,
  `languages`, `interests`, and each file in `work`, `projects` and `education`) MUST open the CV
  app, or bring it to the front, with that section or entry in view and its heading announced.
  Opening `cv.json` MUST open the CV app at its start.
- **FR-012**: On desktop, opening a file whose name ends in `.ts`, `.mts`, `.cts`, `.js`, `.mjs`
  or `.cjs` MUST open it in a Playground window of its own (008), or bring that window to the
  front (FR-050, FR-051).
  On mobile, where the Playground shows its "best on desktop" screen (008 FR-058), such a file
  MUST open in Files' preview (FR-013), which MUST say in site text that it runs in the Playground
  on desktop or in the Terminal with `node` or `ts-node`.
- **FR-013**: Every other file MUST open in Files' own preview, which shows its text exactly as
  `cat` shows it (006 FR-047), selectable and copyable, as text and never as markup, except a
  spec's file (FR-014). A file built from the CV or the spec list MUST be shown read only. The
  visitor's own text files MUST be edited in the preview as FR-015 sets; their code files (`.ts`,
  `.mts`, `.cts`, `.js`, `.mjs`, `.cjs`) MUST stay read only in it, because they open in the
  Playground on desktop (FR-012).
- **FR-014**: Opening a spec's file MUST show, in the preview, the spec's full text, read only,
  selectable and copyable, as the spec is written and never as markup, under a heading that shows
  what `cat` shows for it in the Terminal (006 FR-047): its number, name, status, count of active
  requirements and a link to the spec in the repository. Every spec's text MUST be published into
  the site when it is built, from the spec in the repository, so it can never differ from it
  (Constitution IV), and a build in which a listed spec has no text MUST fail. The text MUST be
  kept for offline reading as the site's other offline content is, and MUST NOT slow the site's
  first load (FR-006, SC-008). The Terminal's `cat` of a spec's file is unchanged (006 FR-047).
- **FR-015**: Files' preview MUST edit the text of the visitor's own files that are not code files
  (FR-013): a plain text editor in the preview, with Save. Save MUST write the editor's text to
  the file, and a file made with New File MUST open there empty, ready to be filled. Save MUST be
  a button, and MUST also have the key of the visitor's system, `Cmd+S` or `Ctrl+S`, only where
  FR-007 allows it. A Save that would pass the space (FR-023) MUST be refused, as that sets, with
  the editor's text kept. The editor MUST NOT trap focus: Tab moves on, as 005 FR-030 sets, and
  indenting is left to the Terminal's vim view. Files MUST say in site text that Save made the
  change, and a screen reader MUST be told so (FR-036).
- **FR-016**: While the editor's text differs from its file, the preview MUST mark it unsaved, in
  text and not by color alone. Before going to another file or folder, closing the preview or
  closing Files with unsaved text, Files MUST ask whether to save, discard or cancel. Unsaved text
  isn't kept when the page is reloaded or closed.
- **FR-017**: When the open file changes elsewhere, such as in the Terminal, the vim view or
  another tab, the editor MUST take the new text if it has no unsaved changes, and otherwise keep
  the visitor's text and say the file changed. When the file is renamed, the preview MUST follow
  its new name. When it is deleted, or Reset my files removes it, the editor MUST keep its text,
  marked unsaved with no file, and say so, and Save then MUST ask for a name and a folder, refusing
  names as FR-033 does and protected folders as FR-034 does.

**What the site keeps**

- **FR-020**: The visitor's files and folders in the home folder, and inside folders they made,
  MUST be kept in their browser, on their device, as they change, so closing an app, reloading
  the page or a later visit in the same browser finds them as they were left, until the visitor
  resets them (FR-026) or clears the site's data. `/tmp` MUST NOT be kept: it is emptied each time
  the Terminal opens, as before (006 FR-073), and at the start of each visit.
- **FR-021**: The visitor's files MUST never leave their browser. The site MUST make no request
  that carries them or their names (005 FR-054, 006 FR-022). A program run with `node` reaches
  them only as 009 FR-029 sets, and Playground code runs apart from them (008 FR-039).
- **FR-022**: When the browser can't keep files, because site storage is turned off or full or a
  write to it is refused, the visitor's files MUST be kept while the page stays open, and Files MUST
  say in site text that they won't be kept after the page closes. The notice is shown in Files
  only, never in front of the CV or as a banner over the shell (Constitution VII). A private
  window that accepts writes and drops them when it closes gives no reliable sign, so it gets no
  notice (Session 2026-12-10).
- **FR-023**: The visitor's files, in every app, MUST together hold at most 1 MB, as 006 FR-073
  sets. Files MUST show how much of it is used. A change in Files that would pass it MUST be
  refused with a message in site text naming the limit, and change nothing. The Terminal, vim and
  programs keep their own errors for it (006 FR-073, FR-080, 009 FR-029).
- **FR-024**: A change to the files made by any app MUST be seen by every other app in the same
  page at once: an open Files view MUST update without the visitor asking, and the Terminal,
  programs and the Playground MUST see it at their next read.
- **FR-025**: A change made in one tab of the site MUST be seen in every other open tab of the
  site in the same browser: an open Files view there within 2 seconds, and every other app at its
  next read. When two tabs change the same file, the last write MUST win, and every write MUST be
  kept whole or not at all.
- **FR-026**: Files' menu MUST hold Reset my files. After the visitor confirms, in a dialog that
  says how many files and folders will go, it MUST remove every file and folder the visitor made,
  in the home folder and `/tmp`, leave the site's own files unchanged, and stop keeping anything
  of theirs until they make a file again. It MUST NOT change the Playground's kept code or options
  (008 FR-019, FR-080).
- **FR-027**: When a new version of the site gives a site file or folder a name a visitor's entry
  already has in the same folder, the visitor's entry MUST be kept, with all it holds, under the
  first free name made by adding `-2`, `-3` and so on before any extension. The next time Files
  opens, it MUST say once, in site text, which names changed.
- **FR-028**: When kept files can't be read, Files MUST say so in site text and offer Reset my
  files, and MUST show the site's own files. The CV app, the Terminal and the Playground MUST keep
  working, never blank or broken.

**Managing the visitor's files**

- **FR-030**: In the home folder and in folders the visitor made, Files MUST offer New Folder and
  New File. Each MUST create the entry with a name the design sets, ready to be renamed at once,
  and select it.
- **FR-031**: Files MUST let the visitor rename any of their files and folders. The new name MUST
  apply everywhere at once (FR-024).
- **FR-032**: Files MUST let the visitor delete any of their files and folders, after a
  confirmation that names the entry and, for a folder, how many entries it holds in all. Deletion
  is permanent: Files has no trash.
- **FR-033**: Files MUST refuse a name that is empty, is `.` or `..`, holds `/`, is longer than 255
  characters, or matches an entry already in that folder as the Terminal matches names (006
  FR-045). It MUST say why in site text, and keep the typed name for the visitor to change.
- **FR-034**: Files MUST NOT offer rename, delete or editing for an entry built from the CV
  document or the spec list, or New Folder and New File inside a protected folder (006 FR-049).
  Where the visitor looks for them, Files MUST say in site text that the entry is part of the site
  and read only.

**Access**

- **FR-035**: Every action in Files MUST be possible with the keyboard alone: moving between
  entries with the arrow keys, opening with Enter, going up, creating, renaming, deleting,
  editing and saving a text file, and resetting, with a visible focus indicator at every step, as
  the approved design sets the keys.
- **FR-036**: A screen reader MUST be told the folder's place and its count of entries when a
  folder opens; each entry's name, kind and whether it is read only; whether the open text file
  has unsaved changes; and the result of every create, rename, delete, save and reset. After a
  rename, focus MUST land on the renamed entry, and
  after a delete on the entry that followed it, or the one before when it was last.
- **FR-037**: On mobile, every action MUST be reachable with single taps, with targets of at least
  44 by 44 CSS px, and no action MUST need a swipe, long press or drag.
- **FR-038**: Files MUST read without horizontal page scrolling from 320 px wide and at 200% text
  size; a long name MUST wrap or be shortened with its full name available to every visitor.
  With reduced motion set, Files MUST have no non-essential animation.

**The Terminal on the shared files**

- **FR-040**: The Terminal's file system MUST be the site's shared file system: every file and
  folder the visitor makes or changes in the Terminal, with any command, redirect, the vim view or
  a program, MUST be the same one Files and the Playground see, and the other way round.
- **FR-041**: `open files` MUST open Files, or bring it to the front, at the home folder. `open`
  with a word that isn't one of the app names it accepts MUST take the word as a path (006
  FR-045): a folder opens in Files at that folder, a file in its app as FR-010 to FR-014 set, and
  a path that doesn't exist gets the reply of 006 FR-048 and the list of names `open` accepts.
  An app name wins over a file of the same name: `open about` opens About this site, `open
  ./about` the file.

**The Playground saves and opens files**

- **FR-050**: On desktop, the Playground MUST open files in windows of their own: at most one
  plain Playground window, which holds no file, and at most one window per file, with at most 5
  Playground windows in all. Opening a file that is open MUST bring its window to the front and
  focus it. Opening a file with 5 Playground windows open MUST open none and say in site text to
  close one first. Activating the Playground's dock item MUST bring the plain Playground to the
  front, or open it when none is open, holding its kept code (008 FR-019), which is the starting
  code only after Save As has made the plain Playground a file's window (FR-052). Every Playground window MUST
  hold Open, Save and Save As in its menu, each with VS Code's default key for the visitor's
  system where 008 FR-084 lets the editor take it.
- **FR-051**: Open, and opening a code file from Files (FR-012) or the Terminal (FR-041), MUST let
  the visitor choose or name a file ending in `.ts`, `.mts`, `.cts`, `.js`, `.mjs` or `.cjs` from
  the shared files, browsing folders from the home folder, and MUST open it in its own window as
  FR-050 sets. A file's window MUST hold that file's text, and its title MUST name its path, such
  as `~/fizzbuzz.ts`. A file built from the site is opened read only.
- **FR-052**: Save MUST write the editor's text to the window's file. With no file, or a
  read-only one, it MUST act as Save As. Save As MUST ask for a name and a folder, starting in the
  home folder with a `.ts` name, MUST refuse names as FR-033 does and protected folders as FR-034
  does, and MUST ask before replacing an existing file. After Save As the window MUST hold the new
  file; Save As in the plain Playground makes it that file's window and sets the plain
  Playground's kept code back to the starting code, so the dock next opens a plain Playground with
  the starting code (FR-050).
- **FR-053**: While a window's text differs from its file, its title MUST mark it unsaved, in
  text and not by color alone. The plain Playground's code and each file's unsaved text MUST be
  kept as 008 FR-019 keeps code; closing the plain Playground keeps its code, and opening it again
  shows it. After a reload the Playground's windows come back as 012-settings keeps them (its
  FR-075); a file's window that comes back, or opening a file
  with kept unsaved text, MUST show that text, still marked unsaved. Amended 2026-12-16
  (012-settings, FR-082): it said "After a reload no Playground window is open (005); opening a
  file with kept unsaved text MUST show that text". Kept unsaved text of a file
  that no longer exists MUST be dropped.
- **FR-054**: When a window's file changes elsewhere, the window MUST take the new text if it has
  no unsaved changes, and otherwise keep the visitor's text and say the file changed. When the file
  is renamed, the window MUST follow its new name. When it is deleted, the window MUST keep its
  text, marked unsaved with no file, and say so.
- **FR-055**: Closing a file's window MUST close the file. With unsaved changes it MUST first ask
  whether to save, discard or cancel; cancel MUST leave the window open, and discard MUST also
  drop the file's kept unsaved text. Opening a file never replaces another window's text.
- **FR-056**: A shared link (008 FR-053) MUST open its code in the plain Playground, as 008 sets,
  leaving every file's window as it is. Reset (008 FR-080) in the plain Playground MUST work as
  008 sets; in a file's window it MUST reset the Playground's settings and leave the file's text
  as it is. Reset my files (FR-026) MUST keep each open file's window with its text, marked
  unsaved with no file, and drop the kept unsaved text of files with no window.
- **FR-057**: Each Playground window MUST still compile and run one file of code at a time:
  imports of the visitor's other files are not resolved (008's scope). The Playground's settings
  are shared by all its windows.

**Amendments to older specs** (approved with this spec, Constitution XI)

- **FR-060**: This feature MUST amend 005-os-shell: its assumption "Nothing is remembered between
  visits" becomes "No window, position or scroll position is remembered between visits. The
  visitor's files are kept as 010-files-app sets (its FR-020)."; FR-012, so an app that opens
  files in windows of their own, as the Playground does (010 FR-050), has one window per open
  file beside its own, and its dock item brings its own window forward or opens it; and the
  assumption "One window per app", to match. Each amendment is recorded in 005 with this feature
  named, as Constitution XI sets.
- **FR-061**: This feature MUST amend 006-terminal, recording each change with this feature named:
  FR-021, so closing the Terminal clears `/tmp` but no longer the visitor's other files; FR-022, so
  files the visitor writes are kept in their browser, on their device, as 010 FR-020 sets; FR-073,
  so the visitor's files outside `/tmp` are kept between visits and shared with every app
  (010 FR-020, FR-040), while `/tmp` is still emptied each time the Terminal opens; FR-014, for
  `open files` and paths (010 FR-041); its **Visitor's file** entity; and its assumptions "Nothing
  is remembered between visits" and "File system", and the out-of-scope lines "A file system shared
  with other apps, or a Files app" and "keeping the visitor's files after the Terminal closes".
- **FR-062**: This feature MUST amend 008-typescript-playground, recording each change with this
  feature named: FR-019, so the kept code includes each file's unsaved text (010 FR-053); FR-080,
  so Reset in a file's window resets only the settings (010 FR-056); its
  assumption "What the Playground remembers"; and the out-of-scope line "A shared file system and
  saving code as files (Files)", which this feature brings into scope.
- **FR-063**: This feature MUST amend 009-terminal-node's assumption "The Terminal's files last
  for the visit, as they do today", so they are kept as 010 FR-020 sets. 009 FR-029 is unchanged,
  as it refers to 006's rules.

**The checks**

- **FR-070**: The shell's offline check (005 FR-059) MUST also, after one online visit with the network
  then off, open Files in each shell, open a folder, a CV file and a spec's file (confirming its
  full text shows), and create, edit and save, rename and delete a visitor's file.
- **FR-071**: The keyboard, accessibility and Lighthouse checks of both shells (005) MUST pass with
  Files open, at phone and desktop widths.
- **FR-072**: An automated check MUST make a file in Files, type text into it, save, and confirm
  the Terminal lists it and `cat` shows the text, make one in the Terminal and confirm Files lists
  it and shows its text, reload and confirm both remain, and reset and
  confirm both are gone.

### Key Entities

- **Shared file system**: the site's one tree of folders and files, rooted at `/`, with the home
  folder `/home/guest` (`~`) and `/tmp`. It holds the site's own files, built from the CV document
  and the spec list (006 FR-043), and the visitor's files. Files, the Terminal, the vim view,
  programs (009) and the Playground all work on it.
- **Site file**: a file or folder built from the CV document or the spec list. Read only for every
  app, rebuilt with each site version, never kept in the visitor's browser.
- **Spec text**: the full text of one feature spec, published into the site when it is built and
  shown only in Files' preview (FR-014). Not part of the visitor's files and not in the space.
- **Visitor's file**: a file or folder the visitor made, in any app. It has a name, a place, its
  text, its size and when it last changed. Kept in the visitor's browser between visits, outside
  `/tmp`, until reset.
- **Space**: the 1 MB the visitor's files share across every app (006 FR-073).
- **File window** (Playground): a Playground window holding one of the visitor's files: its path,
  its text and whether that text is unsaved. The window isn't kept between visits; its unsaved
  text is, with the Playground's code (008 FR-019, FR-053).
- **File kind**: what decides where a file opens: folder, CV (a CV section or entry, or
  `cv.json`), spec, code (by its ending) or text.

## Shell Scope *(mandatory)*

| Shell | Supported | Instead |
|-------|-----------|---------|
| Desktop (macOS-style) | Yes | - |
| Mobile (iOS-style) | Yes | Code files open in Files' read-only preview instead of the Playground, which is desktop only (FR-012). |

The Terminal's file sharing and `open` changes (FR-040, FR-041) apply in both shells, including the
pocket terminal. Saving and opening files in the Playground (FR-050 to FR-057) is desktop only,
as the Playground is.

**CV path**: Unchanged. The CV stays one click (desktop) or one tap (mobile) from first load, and
`/cv` remains a plain server-rendered page. Files adds an icon to the dock and the home screen and
nothing in front of the CV; nothing of it loads until it is opened (FR-006), and its storage
notice shows only inside Files (FR-022).

## Offline Behavior *(mandatory)*

- **Works offline**: Fully, after one complete online visit.
- **Available offline**: everything: browsing the site's files and the visitor's, opening each
  file in its app, creating, renaming, deleting and resetting, the Terminal on the shared files,
  reading every spec's full text, editing and saving the visitor's text files, and the
  Playground's Open, Save and Save As (FR-070).
- **Needs the network**: only the first visit, to fetch the site and the specs' text, and following
  a spec's link to the repository (FR-014), which leaves the site.
- **Offline state shown**: none is needed inside Files. A spec's repository link offline gets the
  browser's own offline page in a new tab, as every outside link of the site does; Files itself
  stays as it was.

## Design *(mandatory)*

**UI change**: design artifacts live in `specs/010-files-app/design/`:

- [x] ASCII wireframe of every new screen or state, per shell: Files at the home folder, inside a
  folder, the preview (a spec's full text read only, a text file in the editor with Save and its
  unsaved mark, a read-only code file), New Folder and New File with their name being typed, a
  refused name, the delete, reset and unsaved-changes confirmations, a refused save (FR-015), the
  file-changed and file-gone notices (FR-017), the storage notice (FR-022), the names-changed
  notice (FR-027), the unreadable-files state (FR-028); and on desktop
  the Playground's Open and Save As dialogs, its title with a file and the unsaved mark, and the
  unsaved-changes question; and, added 2026-12-10, the plain Playground beside two file windows,
  the dock with them, the close question, and the too-many-windows message (FR-050 to FR-055)
- [x] PNG exports of the approved Penpot mockup, per shell (or of the interim local mockup, under
  the constitution's interim provision), including Files' icon in the dock and on the home screen
- [x] Penpot file link: [012 Files — Graphite](http://localhost:9001/#/workspace?team-id=b035a999-a5cc-811a-8009-11dbe27bdcb5&project-id=b035a999-a5cc-811a-8009-11dbe281569f&file-id=b035a999-a5cc-811a-8009-11e33aed4b39&page-id=bb3e6ab3-b4a1-8028-8009-11e42d655f51) (not needed for an interim local mockup until the provision ends)
- [x] `review.md` sign-off by the project owner, naming the mockup version and date

The Terminal's changes add no screen or state: `open` and the shared files print what the
Terminal already prints.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From first load, a visitor reaches Files in one click (desktop) or one tap (mobile),
  and the CV stays one click or tap away with Files added.
- **SC-002**: For 100% of the site's files, Files and the Terminal's `ls` list the same names, in
  the same order, at every folder.
- **SC-003**: A file made, renamed or deleted in Files or in the Terminal shows in the other in
  the same page at once, and in another tab within 2 seconds, in 100% of check runs.
- **SC-004**: The visitor's files survive a reload, closing every app and a later visit in the
  same browser in 100% of check runs, and are gone after Reset my files in 100%.
- **SC-005**: No request the site makes carries the visitor's files or their names.
- **SC-006**: Every action in Files can be done with the keyboard alone, with touch alone, and
  with a screen reader, in both shells.
- **SC-007**: After one online visit, every Files action works with the network off.
- **SC-008**: Both shells keep a Lighthouse score of 90 or more in every category on both profiles
  and no automated WCAG 2.2 Level AA violation, with Files open, and the site root's first load is
  no slower with Files added.
- **SC-009**: A visitor saves Playground code as a file and runs it with `ts-node` in the Terminal
  in under one minute, with no instructions beyond the menu's labels.
- **SC-010**: Every spec's full text opens in Files with the network off, after one online visit,
  and matches the spec in the repository at the build, in 100% of check runs.
- **SC-011**: A visitor writes text into a new file in Files, saves it, and reads it with `cat`
  in the Terminal in under one minute, with no instructions beyond the labels; text saved is
  never lost or left half-written, and text not saved is never written to the file.

## Assumptions

- **The tree**: Files shows the same tree the Terminal has (006 FR-043, FR-045), with the visitor's
  files beside the site's in the home folder, rather than a separate "My files" folder. The design
  may add shortcuts to places such as `work` or `specs`, as long as the tree stays one.
- **Space**: the Terminal's 1 MB limit is kept and now covers every app (FR-023). It is small next
  to what browsers allow a site, and ample for notes and code.
- **What is kept**: only the visitor's files. The Terminal's output, command history and variables,
  open windows and their positions are still not kept between visits; saving the rest of the OS's
  state and the visitor's preferences belong to later work and Settings.
- **`/tmp`**: stays scratch space, emptied each time the Terminal opens and at each visit, as Linux
  users expect, and not shown in Files, which starts at home (FR-003, FR-020).
- **Reset**: Files holds Reset my files. Settings, when it ships, may also offer it. The
  Playground's own Reset is separate (008 FR-080).
- **Opening CV files in the CV app**: the CV app is the CV files' app, so a recruiter who opens one
  reads the CV, not a raw text. `readme` and spec files have no app of their own and open in the
  preview.
- **Spec text**: opening a spec in Files shows its full text, kept with the site for offline reading
  (the owner's choice, 2026-12-09). This makes the site's offline content larger by the size of the
  specs; the plan states how much, and the first-load, offline and Lighthouse checks (SC-007,
  SC-008, SC-010) still have to pass. The Terminal's `cat` of a spec keeps showing the entry and its
  link (006 FR-047), so the full text is a Files feature; putting it in the Terminal's file system
  would be later work.
- **Editing in Files**: the preview of the visitor's own text files is a plain text editor with
  Save (the owner's choice, 2026-12-09), beside the Terminal's vim view and the Playground; all
  three write the same file, last write wins (FR-025). Unsaved text is not kept across a reload,
  unlike the Playground's, to keep the editor small; the question before leaving a file (FR-016)
  and Save are what protect it.
- **No moving, copying, drag and drop, upload or download in Files**: the visitor moves and copies
  files with `mv` and `cp` in the Terminal. Taking files to and from the device belongs to later
  work, as Handoff does (vision).
- **Show specs**: Files gets "Show specs" as every app does (007 FR-001); this spec adds nothing to
  007.
- **Spotlight** searches files once it ships, as the vision plans; Files has no search of its own.
- **009** is amended for its one stale assumption (FR-063), beyond the 005, 006 and 008 the input
  names, so no approved spec contradicts what ships.
- **The vision**: its "What the site remembers" says 005 and 006 remember nothing today and that
  the features adding files amend them. This feature's pull request updates that sentence, and the
  planned order, once Files ships.
- **Manual checks**: the screen-reader passes of SC-006 are done by hand, and may be deferred to
  the final testing phase under the constitution's interim provision on deferred manual checks.
- **Out of scope**:
  - Moving and copying in Files, drag and drop, a trash, and taking files to or from the device.
  - Search in Files (Spotlight), file previews beyond text, and editor features beyond plain text
    (highlighting, find and replace, indenting with Tab).
  - A spec's full text in the Terminal's file system, and editing a spec.
  - Keeping the Terminal's history, output or variables, or the shell's windows, between visits.
  - Imports between the visitor's files in the Playground, and tabs in a Playground window.
  - Keeping the Playground's windows between visits (their unsaved text is kept, FR-053).
  - Changing the site's own files, in any app.
  - Sharing files with other people or devices (Handoff, after the first release).
- **Depends on**: Constitution II to IX and the interim provisions on local mockups and deferred
  manual checks; the requirement traceability check (001); the CV content source and content check
  (002); the design tokens source and token check (003); `/cv`'s offline storage and checks (004);
  the OS shell, its app list, windows, full-screen apps and checks (005), amended (FR-060); the
  Terminal, its file system, vim view and `open` (006), amended (FR-061); the requirement
  inspector (007); the Playground (008), amended (FR-062); Node in the Terminal (009), amended
  (FR-063); and an approved mockup of Files in both shells and of the Playground's file dialogs,
  with its review sign-off.
