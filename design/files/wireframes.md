# Wireframes: Files

These wireframes show structure, order and behavior only. The Penpot file sets the visual design,
and its exports are in [exports/](README.md). The frames aren't to scale. Desktop frames
stand for a 1440 × 900 browser window, phone frames for 375 × 812 unless a frame says otherwise.

Text in `[brackets]` comes from the CV document, the spec list or the visitor. Everything else is
site text, set by this design. The full list is under [Site text](#site-text).

## Legend

The shell's, the Terminal's and the Playground's legends hold. These marks are new:

| Mark | Meaning |
|------|---------|
| `📁 name/` | A folder: a glyph and a trailing slash, as the Terminal shows it |
| `▤ name` | A file. The glyph tells its kind: CV (document with a dot rail), spec (sheet), code (braces), text (lines) |
| `🔒` | Read only: a lock glyph and the words "read only", never the glyph alone |
| `(Save)` | A filled button, the window's main action |
| `[ New File ]` | An outlined tool button: a glyph and a name |
| `░░░░░` | The selected row: a faint lilac band and a 2 px periwinkle edge |
| `● Unsaved` | A chip next to the file's name: an amber dot and the word |
| `:::::` | The scrim inside Files' window behind a dialog. It never covers the shell |
| `▏` | The editor's cursor, a steady mint bar |

## Design values the spec leaves to the design

| Value | Set to | Spec |
|-------|--------|------|
| Name and icon | **Files**. An original glyph: an orange folder with a sheet of paper on a dark brown tile with 14 px corners. It copies no Finder, Windows or other folder logo | FILES-001 |
| Place in the dock and on the home screen | After the CV app, the Terminal and the Playground | FILES-001 |
| Window when opened | 880 × 580 px. Its right edge 40 px inside the desktop area's right edge, its top 64 px below the top of the window in front, so that window's title bar and app bar stay visible. Fitted to the area as the Playground is. With no window open, centered. At 1440 × 900 with the CV window open: x 520, y 88 in the area | FILES-001, SHELL-018 |
| Layout | A 44 px toolbar (Up, the place, New Folder, New File, the window's menu); under it, any notice; then the list, and beside it the preview when a file is open; a 28 px status bar with the entry count and the space used | FILES-002 to FILES-004 |
| Narrow window | Below 640 px wide, the preview replaces the list, with a Back control, as on the phone; the tools keep only their glyphs and keep their names for screen readers | FILES-038 |
| The list | 32 px rows (44 px on a phone): kind glyph, name, kind, and for the visitor's files size and when it last changed. The site's own entries come first, then the visitor's after a hairline, in name order. With the preview open, the list is 320 px wide and shows only glyph, name and the read-only mark | FILES-002, FILES-004 |
| The place | As the Terminal's prompt shows a path: `~`, `~/work`, `~/notes`. A path button for each level of the place, so the visitor can go straight to any folder above | FILES-003 |
| The preview | A header with the file's name and kind, then the text. A site file shows `🔒 Read only`. A visitor's text file is an editor, with the header holding `(Save)` and the saved state: `Saved` or `● Unsaved changes`. A spec shows its heading (number, name, status, count, repository link), then its full text in a read-only code surface | FILES-013 to FILES-016 |
| The editor | JetBrains Mono 13 px on 20 px lines, on the code surface of the Playground, with no line numbers and no highlighting. Tab moves focus on | FILES-015 |
| The space | At the right of the status bar: `38 KB of 1 MB used` with a 96 × 6 px bar. Amber from 90%, rose when full | FILES-023 |
| Notices | One line under the toolbar with a glyph and a colored left edge: tick and mint when done, triangle and amber for a warning, cross and rose for an error, circle and periwinkle to inform. Each has its action and a dismiss control | FILES-017, FILES-022, FILES-027, FILES-028 |
| Dialogs | Inside Files' window only: the window's content dims behind them, the shell and the other windows don't. 400 px wide, a heading, one paragraph, two buttons, the safe one focused | FILES-026, FILES-032 |
| The name being typed | An inline field in the row, the whole name selected, with the refusal's reason under it in rose | FILES-030, FILES-033 |
| Names for new entries | `untitled` and `untitled folder`, numbered `untitled-2` and so on when taken | FILES-030 |
| Playground file dialogs | Open and Save As are dialogs inside the Playground's window, 520 px wide, with the place, a list of folders and files (Open shows only code files and folders), and for Save As a name field starting at `untitled.ts` | FILES-050 to FILES-052 |
| Playground title | `~/fizzbuzz.ts` for a file; `~/fizzbuzz.ts · Unsaved changes` with changes; `Playground` with no file | FILES-051, FILES-053 |

## Desktop shell

### The window

```
+-- Files --------------------------------------------------------- [Show specs] --+
| [x] [-] [^]                          Files                                        |
+-----------------------------------------------------------------------------------+
| (↑ Up)  ~ › work                       [ New Folder ] [ New File ]  [ ⋯ ]         |
+-----------------------------------------------------------------------------------+
|  (notice, when there is one)                                                  [x] |
+-----------------------------------------------------------------------------------+
|  📁 work/          Folder                    |                                    |
|  ▤ about           CV                        |        the preview, when a         |
|  ░ ▤ moredevs      CV     🔒 read only       |        file is open                |
|  ...                                         |                                    |
+----------------------------------------------+------------------------------------+
|  11 items                                              38 KB of 1 MB used ▬▬▬▬▭▭▭ |
+-----------------------------------------------------------------------------------+
```

### D01 · The home folder

```
| (↑ Up disabled)  ~                           [ New Folder ] [ New File ]  [ ⋯ ] |
| Name                      Kind        Size     Changed                          |
| ▤ cv.json                 CV  🔒 read only                                      |
| ▤ about                   CV  🔒 read only                                      |
| ▤ contact                 CV  🔒 read only                                      |
| 📁 work/                  Folder  🔒 read only                                  |
| 📁 projects/ · 📁 education/ · ▤ skills · ▤ languages · ▤ interests             |
| ▤ readme                  Text  🔒 read only                                    |
| 📁 specs/                 Folder  🔒 read only                                  |
| ------------------------------------------------------------------------------- |
| 📁 notes/                 Folder       3 items     Dec 9                        |
| ▤ todo.txt                Text         142 B       Dec 9                        |
| 12 items                                                    38 KB of 1 MB used  |
```

Opens focused, with the CV window behind it. Up is dimmed at home.

### D02 · Inside a folder

```
| (↑ Up)  ~ › work                                                                |
| ░ ▤ independent-contractor     CV  🔒 read only                                 |
|   ▤ moredevs                   CV  🔒 read only                                 |
| 2 items                                                                          |
```

Up selects the folder just left in the parent. Opening `moredevs` brings the CV app to the front
at that entry.

### D03 · A spec's full text

```
| (↑ Up)  ~ › specs                                                               |
| ▤ cv-pdf.md 🔒       | Files                                       🔒 Read only  |
| ░ ▤ files.md 🔒      | 46 requirements · Open the spec ↗                         |
|                      | ---------------------------------------------------------|
|                      | # Files                                                   |
|                      | prefix: FILES                                             |
|                      | ...                                (scrolls)              |
```

The text is shown as written, in the code surface, selectable and copyable. It reads offline. The
signed export shows the spec with a number and a status, which the site no longer shows
([the backlog](../../docs/backlog.md)).

### D04 · A text file in the editor, unsaved

```
| ▤ todo.txt  Text    | todo.txt  Text              ● Unsaved changes   (Save)    |
|                      | ---------------------------------------------------------|
|                      | Buy bread▏                                                |
```

### D05 · New File being named

```
| ░ ▤ [untitled__________]   Text        0 B      now                              |
```

The whole name is selected. Enter confirms, Escape keeps `untitled`.

### D06 · A refused name

```
| ░ ▤ [notes______________]                                                       |
|     ✕ A file named notes is already in this folder. Pick another name.           |
```

The typed name stays for the visitor to change.

### D07 · Delete a folder

```
+-- Delete notes? -------------------------------------+
| notes holds 3 items. They are deleted for good,      |
| and Files has no trash.                              |
|                       (Keep it)   [ Delete ]         |
+------------------------------------------------------+
```

Keep it is focused. A file's dialog names the file and omits the count.

### D08 · Reset my files

```
+-- Reset my files? -----------------------------------+
| This removes the 2 folders and 5 files you made, in   |
| every app. The site's own files stay. The            |
| Playground's code is not touched.                    |
|                       (Keep them)  [ Reset ]         |
+------------------------------------------------------+
```

### D09 · Leaving a file with unsaved changes

```
+-- Save changes to todo.txt? -------------------------+
| Your changes will be lost if you don't save them.    |
|            (Save)  [ Don't save ]  [ Cancel ]        |
+------------------------------------------------------+
```

### D10 · A save that doesn't fit

```
| ✕ Not saved. Your files would pass the 1 MB limit. Make room, then save again.  |
| todo.txt   ● Unsaved changes   (Save)                      1 MB of 1 MB used ▬▬ |
```

The editor keeps its text; the bar is rose.

### D11 · The open file was deleted elsewhere

```
| ⚠ todo.txt was deleted. Your text is still here, unsaved. Save to make a new     |
|   file.                                                                      [x] |
| (no name)   ● Unsaved changes   (Save)                                          |
```

Save then asks for a name and a folder, as the Playground's Save As does.

### D12 · The open file changed elsewhere

```
| ⚠ todo.txt changed in the Terminal. Your text is kept; saving replaces that      |
|   change.                                          [ Show their version ]    [x] |
```

With no unsaved changes the editor takes the new text and no notice shows.

### D13 · Files can't be kept

```
| ⚠ This browser can't keep your files. They stay until you close this page.   [x] |
```

Shown in Files only, never over the CV or the shell.

### D14 · A name was changed by a new site version

```
| ⓘ The site now has a talks folder. Yours is now called talks-2.              [x] |
```

Shown once, the next time Files opens.

### D15 · Kept files can't be read

```
| ✕ Your files couldn't be read. The site's own files are still here.               |
|                                                          [ Reset my files ]    |
```

Only the site's files are listed, so the list is never blank.

### D16 · The Files menu

```
Files   Window
+-------------------------------+
| New Folder                        |
| New File                          |
| Rename                      F2    |
| Delete                  Delete    |
| ---------------------------------|
| Up                       Cmd+↑    |
| Home                              |
| ---------------------------------|
| Reset my files…                   |
| Show specs                        |
| Move… · Resize…                   |
| Minimize · Maximize · Close       |
+-----------------------------------+
```

The keys are research R13's: Rename `F2` (Enter opens, FILES-035), Delete `Delete`, and the Up key
(`Cmd+↑` on a Mac, `Alt+↑` elsewhere). New Folder has no key: `Option+Shift+N` is the shell's
next-window shortcut (SHELL-025, SHELL-007).

### D21 · The folder shown was deleted elsewhere

```
| (↑ Up disabled)  ~                           [ New Folder ] [ New File ]  [ ⋯ ] |
| ⓘ notes was deleted elsewhere. Files went up to ~.                          [x] |
| ▤ cv.json · ▤ about · … · 📁 specs/                                             |
| ------------------------------------------------------------------------------- |
| ▤ todo.txt                Text         142 B       Dec 9                        |
```

When the folder Files shows is deleted, in the Terminal or another tab, Files goes to the nearest
folder above that still exists and says so in an informing notice (FILES-024).

### D22 · Files couldn't load

```
+-- Files --------------------------------------------------------- [Show specs] --+
| ✕ Files couldn't load.                                           [ Try again ] |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```

When Files' interface can't be fetched (a first visit that went offline before it was kept), the
window shows one line in D15's notice form, with Try again and no dismiss. The rest of the shell is
untouched ([files-app.md](../../docs/notes/files/contracts/files-app.md), The bundle).

### The Playground's files (desktop only)

#### D17 · The Playground's menu with Open, Save and Save As

```
Playground   Window
+--------------------------------------+
| Run                       Cmd+Enter  |
| Stop                                 |
| -------------------------------------|
| Open…                        Cmd+O   |
| Save                         Cmd+S   |
| Save As…                Cmd+Shift+S  |
| -------------------------------------|
| Examples… · Compiler options… · Share… |
| ...                                  |
```

The title bar reads `~/fizzbuzz.ts · Unsaved changes`.

#### D18 · Save As

```
+-- Save As ------------------------------------------+
| ~ › notes                                           |
| 📁 ..                                               |
| ▤ fizzbuzz.ts                                       |
| Name  [ untitled.ts___________ ]                    |
|                        (Save)   [ Cancel ]          |
+-----------------------------------------------------+
```

Site folders are listed with a lock and can't be chosen. An existing name asks before replacing.

#### D19 · Open

```
+-- Open ---------------------------------------------+
| ~                                                   |
| 📁 notes/                                           |
| ░ ▤ fizzbuzz.ts      Code                           |
| ▤ cv.json 🔒                                        |
|                        (Open)   [ Cancel ]          |
+-----------------------------------------------------+
```

Only code files and folders are listed.

#### D20 · Unsaved changes in the Playground

```
+-- Save changes to fizzbuzz.ts? ----------------------+
|            (Save)  [ Don't save ]  [ Cancel ]        |
+------------------------------------------------------+
```

#### D23 · Save As would replace a file

```
+-- Replace fizzbuzz.ts? ------------------------------+
| A file with that name is already in notes.           |
| Replacing it puts your code in its place.            |
|                        (Cancel)  [ Replace ]         |
+------------------------------------------------------+
```

Shown over Save As when the name is taken in that folder (FILES-052). Cancel is focused and returns
to Save As with the name still typed; Replace writes the editor's text to that file and opens it.
Same form as D07's dialog.

#### D24 · The plain Playground beside two file windows

```
 Playground   Window
   +-- Playground ---------------------------------------+
   | [Run] ...                                           |
   |   +-- ~/fizzbuzz.ts ---------------------------------------+
   |   | [Run] ...                                              |
   |   |   +-- ~/sort.ts · Unsaved changes ------------------------------+
   |   |   | [Run] [Stop]   Examples   Options   Share                  |
   |   |   | 1 // sort.ts                     | JavaScript  Declarations  |
   |   |   | 2 const items = [42, 7, ...];    | "use strict";             |
   +---|   | ...                              | ...                       |
       +---| Ln 3, Col 1   Spaces: 2          |          TypeScript 7.0.2 |
           +-----------------------------------------------------------------+
                [ CV ] [ Terminal ] [ Playground • ] [ Files ]
```

Each Playground window is a window of its own (FILES-050, SHELL-012 as amended): the plain
Playground's title is `Playground`, a file's window names its path, and an unsaved one adds
` · Unsaved changes` (D17's title, FILES-053). The plain Playground holds its kept code, here the
starting example. A new file window cascades from the front Playground window by the
Playground's window offset (64 px across), fitted to the desktop area above the dock. Every
window has the same toolbar and the same menu (D17), and the menu bar names the focused one's app.

#### D25 · The dock and the Window menu with three Playground windows

```
 Playground  [Window]
            +--------------------------------------------+
            | Go to the menu bar          Option+Shift+M |
            | Go to the dock              Option+Shift+D |
            | Next window                 Option+Shift+N |
            |--------------------------------------------|
            |   Playground                               |
            |   ~/fizzbuzz.ts                            |
            | ✓ ~/sort.ts                                |
            +--------------------------------------------+
                [ CV ] [ Terminal ] [ Playground • ] [ Files ]
```

The dock keeps one Playground item with its usual open mark, whatever the number of windows.
Activating it brings the plain Playground forward, or opens it with its kept code (FILES-050). The
Window menu lists each Playground window by its title, as it lists every window, `✓` on the
focused one; Next window steps through them all.

#### D26 · Closing a file window with unsaved changes

```
+-- Save changes to sort.ts? --------------------------+
| Your changes will be lost if you don't save them.    |
|            (Save)  [ Don't save ]  [ Cancel ]        |
+------------------------------------------------------+
```

D20's question, over the file's window when its close button, the menu's Close or the shell's
close key is used (FILES-055). Save is focused. Save writes and closes; Don't save closes and drops
the file's kept unsaved text; Cancel leaves the window open, focus back in the editor.

#### D27 · Too many Playground windows

```
+-- Close a Playground window first ------------------+
| median.ts didn't open: 5 Playground windows are     |
| open. Close one, then open it again.                |
|                                            (OK)     |
+------------------------------------------------------+
```

The plain Playground and four file windows are open. Shown over the front Playground window, in
D20's form with one button, whether the file was opened from Files, the Terminal's `open` or Open
(FILES-050). Nothing opens and nothing changes; OK is focused and returns focus where it was. The
Terminal also prints the message's text as `open`'s reply.

## Mobile shell

Files is a full-screen app: header with Home, the app's title and Specs, as every app has. There is
one view at a time, so the preview replaces the list and Back returns.

### P01 · The home screen

```
        Alex Profir
 [CV]   [Terminal]   [Playground]
 [Files]
                (About this site)
```

### P02 · The home folder

```
‹ Home          Files             [Specs]
(↑ Up)  ~                    [⋯ Actions]
▤ cv.json                 CV 🔒
▤ about                   CV 🔒
📁 work/                  Folder 🔒
...
📁 notes/                 Folder · 3 items
▤ todo.txt                Text · 142 B
12 items · 38 KB of 1 MB used
```

Rows are at least 44 px tall. New Folder, New File, Rename, Delete and Reset my files are in
**Actions**, a menu of full-width 44 px items, so no action needs a swipe or a long press.

### P03 · Inside a folder

Same as P02 at `~ › work`, with Up first.

### P04 · A spec's full text

```
‹ ~/specs           Files           [Specs]
46 requirements · Open the spec ↗
🔒 Read only
# Files
...
```

### P05 · A text file, unsaved

```
‹ ~/notes       todo.txt          [Specs]
● Unsaved changes                 (Save)
Buy bread▏
```

Back with unsaved changes asks the question of D09.

### P06 · New File being named

The name field is inline in the list, as D05, with the refusal under it as D06.

### P07 · Delete and P09 · Reset

The dialogs of D07 and D08, 320 px wide with 44 px buttons stacked.

### P08 · A code file

```
‹ ~/notes       fizzbuzz.ts       [Specs]
🔒 Read only here
ⓘ This runs in the Playground on a desktop, or in the Terminal with node or ts-node.
const total = ...
```

### P10 · Notices

The notices of D10 to D15 sit under the header as one line that wraps, with the same glyphs and
edges.

P13 is D21 on a phone: the informing notice under the header, the nearest folder above listed.
P14 is D22 on a phone: the one line under the header and nothing else.

## Site text

| Where | Text |
|-------|------|
| App name | Files |
| Empty folder | This folder is empty. |
| Read only | Read only |
| Site entry, on rename or delete | `[name]` is part of the site and can't be changed. |
| Refused name, empty | Give it a name. |
| Refused name, `.` or `..` | `.` and `..` can't be names. |
| Refused name, `/` | A name can't hold `/`. |
| Refused name, too long | A name can be at most 255 characters. |
| Refused name, taken | A file named `[name]` is already in this folder. Pick another name. |
| Delete a folder | Delete `[name]`? `[name]` holds `[n]` items. They are deleted for good, and Files has no trash. |
| Delete a file | Delete `[name]`? It is deleted for good, and Files has no trash. |
| Reset | Reset my files? This removes the `[n]` folders and `[m]` files you made, in every app. The site's own files stay. The Playground's code is not touched. |
| Unsaved question | Save changes to `[name]`? Your changes will be lost if you don't save them. |
| Saved | Saved `[name]`. |
| Not saved, space | Not saved. Your files would pass the 1 MB limit. Make room, then save again. |
| File gone | `[name]` was deleted. Your text is still here, unsaved. Save to make a new file. |
| File changed | `[name]` changed elsewhere. Your text is kept; saving replaces that change. |
| Files not kept | This browser can't keep your files. They stay until you close this page. |
| Names changed | The site now has a `[name]` folder. Yours is now called `[new name]`. |
| Unreadable | Your files couldn't be read. The site's own files are still here. |
| Code file on a phone | This runs in the Playground on a desktop, or in the Terminal with `node` or `ts-node`. |
| Folder gone | `[name]` was deleted elsewhere. Files went up to `[place]`. |
| Files couldn't load | Files couldn't load. |
| Try again | Try again |
| Space used | `[x]` of 1 MB used |
| Replace a file (Save As) | Replace `[name]`? A file with that name is already in `[folder]`. Replacing it puts your code in its place. Buttons: Cancel, Replace |
| Playground window title | `Playground` for the plain Playground; a file's path, such as `~/fizzbuzz.ts`, for a file's window; ` · Unsaved changes` after either while unsaved |
| Close a file window, unsaved | Save changes to `[name]`? Your changes will be lost if you don't save them. Buttons: Save, Don't save, Cancel (D20's) |
| Too many Playground windows | Title: Close a Playground window first. Text: `[name]` didn't open: 5 Playground windows are open. Close one, then open it again. Button: OK |
| Save As onto a file open with unsaved changes | `[name]` is open in another window with unsaved changes. Save or close it there first. |
| A file window's file gone | `[name]` was deleted. Your text is still here, unsaved. Save to make a new file. (as File gone) |
| A file window's file changed | `[name]` changed elsewhere. Your text is kept; saving replaces that change. (as File changed) |
| Reset in a file window, question | Title: Reset the settings? Text: The default options come back. The code in this window stays as it is. Buttons: Reset, Cancel (as the Playground's popup, D8's layout) |
| Reset in a file window, done | The options were reset to the defaults. (no Undo) |

## Accessibility

- The list is one list with the roles of a list box: arrow keys move, Enter opens, `Delete`
  deletes after the dialog, `F2` on a selected visitor's file renames (Enter opens), and Backspace goes up.
- Every dialog moves focus to its safe button, returns it to where it came from and can be left
  with Escape. Focus is never trapped; Tab leaves the editor.
- A screen reader hears the place and the count when a folder opens, each entry's name, kind and
  whether it is read only, whether the open text file is saved, and the result of every create,
  rename, delete, save and reset.
- Read only, unsaved, refused and full are always shown in words as well as in color.
- With reduced motion, nothing animates except what the shell already allows.
- With forced colors, rows, the selection band and the space bar fall back to system colors with
  borders.
