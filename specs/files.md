# Files
prefix: FILES
code: packages/web/src/apps/files, packages/web/src/files, packages/web/src/apps/playground/files.tsx, packages/web/test/files, packages/web/test/playground/files.test.ts, tools/site-check/src/parts/files.ts

An app that browses the site's files: the CV laid out as files, the specs, and the visitor's own
files, each opened in its app. The visitor's files are kept only in their browser, and can be reset.
Files, the Terminal and the Playground all work on this one file system.

**Shells**: desktop and mobile. On mobile, code files open in Files' read-only preview instead of
the Playground, which is desktop only, as is saving and opening files in it.

**Offline**: everything works after one complete online visit, the specs' full text included. Only
a spec's link to the repository needs the network, because it leaves the site.

## The app

### FILES-001 Files app in both shells
The site MUST offer a Files app that declares both shells, so the dock and the home screen show it
in the order the approved design sets (SHELL-003). It MUST open, come to the front, minimize and
close as every app does in each shell (SHELL-012, SHELL-032 to SHELL-035), with one window on
desktop.

### FILES-002 Opens at home, ordered like ls
Files MUST open at the home folder of the site's file system, the one the Terminal shows as `~`
(TERM-043, TERM-045). It MUST list a folder's entries in the order the Terminal's `ls` lists them:
the site's own entries in the approved design's order, then the visitor's in name order (TERM-043,
TERM-073). Folders MUST be told apart from files by more than color. Hidden files, such as `.env`,
MUST be listed with the visitor's other files.

### FILES-003 Moving between folders
Files MUST show the home folder and everything inside it, and nothing above it. It MUST show where
the visitor is as the Terminal's prompt shows a path, such as `~/work`, and MUST let the visitor
open a folder, go up one folder, and go straight to the home folder. Going up MUST select the folder
just left.

### FILES-004 What each entry shows
Each entry MUST show its name and its kind (folder, CV, spec, code or text), and each of the
visitor's files its size and when it last changed. Every entry built from the CV document or the
spec list MUST be marked read only, in text and not by color alone, as `ls -l` marks it (TERM-049).

### FILES-005 CV text from one source
Every word of CV text Files shows MUST come from the CV document, and every name in it from the file
system, so changing a CV fact takes one edit in the CV document and none in Files. The content check
MUST pass over Files with no exception added.

### FILES-006 Nothing loads before it opens
Nothing of Files MUST load before the visitor first opens it in a visit, and opening the site MUST
be no slower with Files added. The CV stays one click or tap away (SHELL-004).

### FILES-007 Shortcuts spare the shell's keys
Files' shortcuts MUST NOT take over a key the shell's shortcuts use (SHELL-025 to SHELL-029), and
MUST follow SHELL-029's rule for shortcuts.

## Opening files

### FILES-010 Folders open in Files
Opening a folder MUST show it in Files.

### FILES-011 CV files open the CV app
Opening a file built from a CV section or entry (`about`, `contact`, `skills`, `languages`,
`interests`, and each file in `work`, `projects` and `education`) MUST open the CV app, or bring it
to the front, with that section or entry in view and its heading announced. Opening `cv.json` MUST
open the CV app at its start.

### FILES-012 Code files open in the Playground
On desktop, opening a file whose name ends in `.ts`, `.mts`, `.cts`, `.js`, `.mjs` or `.cjs` MUST
open it in a Playground window of its own, or bring that window to the front (FILES-050, FILES-051).
On mobile, where the Playground shows its "best on desktop" screen (PLAY-058), such a file MUST open
in Files' preview (FILES-013), which MUST say in site text that it runs in the Playground on desktop
or in the Terminal with `node` or `ts-node`.

### FILES-013 Other files open in the preview
Every other file MUST open in Files' own preview, which shows its text exactly as `cat` shows it
(TERM-047), selectable and copyable, as text and never as markup, except a spec's file (FILES-014).
A file built from the CV or the spec list MUST be shown read only. The visitor's own text files MUST
be edited in the preview as FILES-015 sets; their code files (`.ts`, `.mts`, `.cts`, `.js`, `.mjs`,
`.cjs`) MUST stay read only in it, because they open in the Playground on desktop (FILES-012).

### FILES-014 Specs show their full text
Opening a spec's file MUST show, in the preview, the spec's full text, read only, selectable and
copyable, as the spec is written and never as markup, under a heading that shows what `cat` shows
for it in the Terminal (TERM-047): its name, its count of active requirements, how many are planned
when there are any, and a link to the spec in the repository. Every spec's text MUST be published
into the site when it is built, from the spec in the repository, so it can never differ from it, and
a build in which a listed spec has no text MUST fail. The text MUST be kept for offline reading as
the site's other offline content is, and MUST NOT slow the site's first load (FILES-006). The
Terminal's `cat` of a spec's file shows only what this heading shows (TERM-047).

### FILES-015 Edit and save text files
Files' preview MUST edit the text of the visitor's own files that are not code files (FILES-013): a
plain text editor in the preview, with Save. Save MUST write the editor's text to the file, and a
file made with New File MUST open there empty, ready to be filled. Save MUST be a button, and MUST
also have the key of the visitor's system, `Cmd+S` or `Ctrl+S`, only where FILES-007 allows it. A
Save that would pass the space (FILES-023) MUST be refused, as that sets, with the editor's text
kept. The editor MUST NOT trap focus: Tab moves on, as SHELL-030 sets, and indenting is left to the
Terminal's vim view. Files MUST say in site text that Save made the change, and a screen reader MUST
be told so (FILES-036).

### FILES-016 Unsaved text asks before leaving
While the editor's text differs from its file, the preview MUST mark it unsaved, in text and not by
color alone. Before going to another file or folder, closing the preview or closing Files with
unsaved text, Files MUST ask whether to save, discard or cancel. Unsaved text isn't kept when the
page is reloaded or closed.

### FILES-017 The editor follows outside changes
When the open file changes elsewhere, such as in the Terminal, the vim view or another tab, the
editor MUST take the new text if it has no unsaved changes, and otherwise keep the visitor's text
and say the file changed. When the file is renamed, the preview MUST follow its new name. When it is
deleted, or Reset my files removes it, the editor MUST keep its text, marked unsaved with no file,
and say so, and Save then MUST ask for a name and a folder, refusing names as FILES-033 does and
protected folders as FILES-034 does.

## What the site keeps

### FILES-020 Files are kept between visits
The visitor's files and folders in the home folder, and inside folders they made, MUST be kept in
their browser, on their device, as they change, so closing an app, reloading the page or a later
visit in the same browser finds them as they were left, until the visitor resets them (FILES-026) or
clears the site's data. `/tmp` MUST NOT be kept: it is emptied each time the Terminal opens, as
before (TERM-073), and at the start of each visit.

### FILES-021 Files never leave the browser
The visitor's files MUST never leave their browser. The site MUST make no request that carries them
or their names (SHELL-054, TERM-022). A program run with `node` reaches them only as NODE-029 sets,
and Playground code runs apart from them (PLAY-039).

### FILES-022 When the browser can't keep files
When the browser can't keep files, because site storage is turned off or full or a write to it is
refused, the visitor's files MUST be kept while the page stays open, and Files MUST say in site text
that they won't be kept after the page closes. The notice is shown in Files only, never in front of
the CV or as a banner over the shell. A private window that accepts writes and drops them when it
closes gives no reliable sign, so it gets no notice.

### FILES-023 1 MB of space
The visitor's files, in every app, MUST together hold at most 1 MB, as TERM-073 sets. Files MUST
show how much of it is used. A change in Files that would pass it MUST be refused with a message in
site text naming the limit, and change nothing. The Terminal, vim and programs keep their own errors
for it (TERM-073, TERM-080, NODE-029). Two writers at the same moment, such as two tabs, may leave
the total just over 1 MB: every later write that adds to it MUST then be refused until the total is
back under 1 MB, and nothing already written MUST be lost.

### FILES-024 Changes reach every app
A change to the files made by any app MUST be seen by every other app in the same page at once: an
open Files view MUST update without the visitor asking, and the Terminal, programs and the
Playground MUST see it at their next read. When the folder Files shows is deleted elsewhere, Files
MUST go to the nearest folder above that still exists and say so.

### FILES-025 Changes reach other tabs
A change made in one tab of the site MUST be seen in every other open tab of the site in the same
browser: an open Files view there within 2 seconds, and every other app at its next read. When two
tabs change the same file, the last write MUST win, and every write MUST be kept whole or not at
all.

### FILES-026 Reset my files
Files' menu MUST hold Reset my files. After the visitor confirms, in a dialog that says how many
files and folders will go, it MUST remove every file and folder the visitor made, in the home folder
and `/tmp`, leave the site's own files unchanged, and stop keeping anything of theirs until they
make a file again. It MUST NOT change the Playground's kept code or options (PLAY-019, PLAY-080).
Nothing a running program wrote before the reset MUST be kept, and its later writes MUST follow
FILES-023 and NODE-029 on the emptied file system.

### FILES-027 Names a new version takes
When a new version of the site gives a site file or folder a name a visitor's entry already has in
the same folder, the visitor's entry MUST be kept, with all it holds, under the first free name made
by adding `-2`, `-3` and so on before any extension. The next time Files opens, it MUST say once, in
site text, which names changed.

### FILES-028 When kept files can't be read
When kept files can't be read, Files MUST say so in site text and offer Reset my files, and MUST
show the site's own files. The CV app, the Terminal and the Playground MUST keep working, never
blank or broken.

## Managing the visitor's files

### FILES-030 New Folder and New File
In the home folder and in folders the visitor made, Files MUST offer New Folder and New File. Each
MUST create the entry with a name the design sets, ready to be renamed at once, and select it.

### FILES-031 Rename files and folders
Files MUST let the visitor rename any of their files and folders. The new name MUST apply everywhere
at once (FILES-024).

### FILES-032 Delete after a confirmation
Files MUST let the visitor delete any of their files and folders, after a confirmation that names
the entry and, for a folder, how many entries it holds in all. Deletion is permanent: Files has no
trash.

### FILES-033 Names that are refused
Files MUST refuse a name that is empty, is `.` or `..`, holds `/`, is longer than 255 characters, or
matches an entry already in that folder as the Terminal matches names (TERM-045). It MUST say why in
site text, and keep the typed name for the visitor to change.

### FILES-034 Site entries can't be changed
Files MUST NOT offer rename, delete or editing for an entry built from the CV document or the spec
list, or New Folder and New File inside a protected folder (TERM-049). Where the visitor looks for
them, Files MUST say in site text that the entry is part of the site and read only.

## Access

### FILES-035 Everything works by keyboard
Every action in Files MUST be possible with the keyboard alone: moving between entries with the
arrow keys, opening with Enter, going up, creating, renaming, deleting, editing and saving a text
file, and resetting, with a visible focus indicator at every step, as the approved design sets the
keys.

### FILES-036 What screen readers hear
A screen reader MUST be told the folder's place and its count of entries when a folder opens; each
entry's name, kind and whether it is read only; whether the open text file has unsaved changes; and
the result of every create, rename, delete, save and reset. After a rename, focus MUST land on the
renamed entry, and after a delete on the entry that followed it, or the one before when it was last.

### FILES-037 Single taps on mobile
On mobile, every action MUST be reachable with single taps, with targets of at least 44 by 44 CSS
px, and no action MUST need a swipe, long press or drag.

### FILES-038 Narrow screens and large text
Files MUST read without horizontal page scrolling from 320 px wide and at 200% text size; a long
name MUST wrap or be shortened with its full name available to every visitor. With reduced motion
set, Files MUST have no non-essential animation. A long folder MUST scroll inside Files, never the
page.

## The Terminal on the shared files

### FILES-040 The Terminal shares the files
The Terminal's file system MUST be the site's shared file system: every file and folder the visitor
makes or changes in the Terminal, with any command, redirect, the vim view or a program, MUST be the
same one Files and the Playground see, and the other way round.

### FILES-041 Open files and paths by command
`open files` MUST open Files, or bring it to the front, at the home folder. `open` with a word that
isn't one of the app names it accepts MUST take the word as a path (TERM-045): a folder opens in
Files at that folder, a file in its app as FILES-010 to FILES-014 set, and a path that doesn't exist
gets the reply of TERM-048 and the list of names `open` accepts. An app name wins over a file of the
same name: `open about` opens About this site, `open ./about` the file.

## The Playground saves and opens files

### FILES-050 One Playground window per file
On desktop, the Playground MUST open files in windows of their own: at most one plain Playground
window, which holds no file, and at most one window per file, with at most 5 Playground windows in
all. Opening a file that is open MUST bring its window to the front and focus it. Opening a file
with 5 Playground windows open MUST open none and say in site text to close one first. Activating
the Playground's dock item MUST bring the plain Playground to the front, or open it when none is
open, holding its kept code (PLAY-019), which is the starting code only after Save As has made the
plain Playground a file's window (FILES-052). Every Playground window MUST hold Open, Save and Save
As in its menu, each with VS Code's default key for the visitor's system where PLAY-084 lets the
editor take it.

### FILES-051 Choosing a file in the Playground
Open, and opening a code file from Files (FILES-012) or the Terminal (FILES-041), MUST let the
visitor choose or name a file ending in `.ts`, `.mts`, `.cts`, `.js`, `.mjs` or `.cjs` from the
shared files, browsing folders from the home folder, and MUST open it in its own window as FILES-050
sets. A file's window MUST hold that file's text, and its title MUST name its path, such as
`~/fizzbuzz.ts`. A file built from the site is opened read only.

### FILES-052 Save and Save As
Save MUST write the editor's text to the window's file. With no file, or a read-only one, it MUST
act as Save As. Save As MUST ask for a name and a folder, starting in the home folder with a `.ts`
name, MUST refuse names as FILES-033 does and protected folders as FILES-034 does, and MUST ask
before replacing an existing file. After Save As the window MUST hold the new file; Save As in the
plain Playground makes it that file's window and sets the plain Playground's kept code back to the
starting code, so the dock next opens a plain Playground with the starting code (FILES-050). When
the file it replaces is open in another Playground window, that window MUST close and the saving
window become the file's; if the other window has unsaved changes, Save As MUST be refused, saying
that the file is open with unsaved changes.

### FILES-053 Unsaved mark and kept text
While a window's text differs from its file, its title MUST mark it unsaved, in text and not by
color alone. The plain Playground's code and each file's unsaved text MUST be kept as PLAY-019 keeps
code; closing the plain Playground keeps its code, and opening it again shows it. After a reload the
Playground's windows come back as SETTINGS-075 keeps them; a file's window that comes back, or
opening a file with kept unsaved text, MUST show that text, still marked unsaved. Kept unsaved text
of a file that no longer exists MUST be dropped.

### FILES-054 Windows follow their file
When a window's file changes elsewhere, the window MUST take the new text if it has no unsaved
changes, and otherwise keep the visitor's text and say the file changed. When the file is renamed,
the window MUST follow its new name. When it is deleted, the window MUST keep its text, marked
unsaved with no file, and say so, until the text is saved to a new file.

### FILES-055 Closing a file's window
Closing a file's window MUST close the file. With unsaved changes it MUST first ask whether to save,
discard or cancel; cancel MUST leave the window open, and discard MUST also drop the file's kept
unsaved text. Opening a file never replaces another window's text.

### FILES-056 Shared links and resets
A shared link (PLAY-053) MUST open its code in the plain Playground, as that requirement sets,
leaving every file's window as it is. Reset in the plain Playground MUST work as PLAY-080 sets; in a
file's window it MUST reset the Playground's settings and leave the file's text as it is, asking and
confirming in words about the settings only, with no undo. Reset my files (FILES-026) MUST keep each
open file's window with its text, marked unsaved with no file, and drop the kept unsaved text of
files with no window.

### FILES-057 One file runs at a time
Each Playground window MUST still compile and run one file of code at a time: imports of the
visitor's other files are not resolved. The Playground's settings are shared by all its windows.

## Amendments to older specs

### FILES-060 (removed)

### FILES-061 (removed)

### FILES-062 (removed)

### FILES-063 (removed)

## The checks

### FILES-070 Offline check
The shell's offline check (SHELL-059) MUST also, after one online visit with the network then off,
open Files in each shell, open a folder, a CV file and a spec's file (confirming its full text
shows), and create, edit and save, rename and delete a visitor's file.

### FILES-071 Keyboard, accessibility and Lighthouse checks
The keyboard, accessibility and Lighthouse checks of both shells MUST pass with Files open, at phone
and desktop widths: a Lighthouse score of 90 or more in every category on both profiles, and no
automated WCAG 2.2 Level AA violation.

### FILES-072 Check across Files and Terminal
An automated check MUST make a file in Files, type text into it, save, and confirm the Terminal
lists it and `cat` shows the text, make one in the Terminal and confirm Files lists it and shows its
text, reload and confirm both remain, and reset and confirm both are gone.
