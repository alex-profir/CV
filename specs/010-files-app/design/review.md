# Design Review: Files

**Status**: Approved

<!--
  Status moves from Draft to Approved only when the project owner signs off the design
  (Constitution II). Until then, no code is written for this feature.
-->

**Design**: the Penpot page **012 Files — Graphite**, in the site's Penpot file (file id
`b035a999-a5cc-811a-8009-11e33aed4b39`). Files sits in 005's Graphite shell, beside the CV app, the
Terminal and the Playground. Its own look is the Playground's: the shell's dark surfaces and the
site's three fonts, with a mint-to-teal icon.

## What is reviewed

| Artifact | File |
|----------|------|
| Wireframes: every desktop and mobile state, the design values the spec leaves to the design, accessibility and site text | [wireframes.md](wireframes.md) |
| Exports: desktop at 1440 × 900, 20 states (16 for Files, 4 for the Playground's files) | `exports/desktop-*-1440.png` |
| Exports: phone at 375 × 812 (12 states), 320 × 568 (the home folder and a text file) and 812 × 375 in landscape (the home folder) | `exports/phone-*.png` |
| Notes, sample data and proposed tokens | [README.md](README.md) |
| Penpot file | [012 Files — Graphite](http://localhost:9001/#/workspace?team-id=b035a999-a5cc-811a-8009-11dbe27bdcb5&project-id=b035a999-a5cc-811a-8009-11dbe281569f&file-id=b035a999-a5cc-811a-8009-11e33aed4b39&page-id=bb3e6ab3-b4a1-8028-8009-11e42d655f51), on the owner's local Penpot, so only the owner can open it |

## Design decisions

- **Name and icon**: **Files**, after the CV app, the Terminal and the Playground. The icon is a
  folder with a tab in night on a mint-to-teal tile with the shell's 14 px corners. It is drawn for
  this site and copies no Finder, Windows or other folder logo.
- **Window**: 880 × 580 px, opened 64 px below the window in front and 40 px inside the right edge.
- **Layout**: a toolbar (Up, the place, New Folder, New File, the window's menu), any notice under
  it, the list on the left and the preview on the right when a file is open, and a status bar with
  the entry count and the space used.
- **The list**: the site's own entries first, then the visitor's after a hairline. Folders and
  files are told apart by their glyph and a trailing slash; read only is a lock and the words.
- **The preview**: a spec shows its full text read only; a visitor's text file is an editor with
  Save and a saved or unsaved state, in words; code files stay read only.
- **Dialogs and notices**: inside Files' window only, with the safe button focused. Notices are one
  line under the toolbar with a glyph and a colored edge.
- **Phone**: one view at a time, with a 44 px row and the actions in an Actions sheet, so no action
  needs a swipe or a long press.
- **The Playground's files**: Open, Save and Save As in its menu, two dialogs, and the file's path
  and an unsaved mark in the window's title.
- **New tokens**: listed in [README.md](README.md#proposed-tokens).

## Original look

- [x] The folder icon, the glyphs and the layout are drawn for this site in its own tokens and
  fonts. Nothing comes from or traces an Apple, Microsoft or other product's file manager.

## Sign-off

- Reviewed mockup version: the Penpot page **012 Files — Graphite**, as exported to `exports/` in
  commit `dea6da0`
- Date: 2026-12-09
- Approved by: Alex Profir (project owner)
- Notes: Approved in review of the Penpot page and its 35 exports. The Penpot link was added on
  2026-12-09; it points at the owner's local Penpot.

## Design update (T104)

**Status**: Approved (2026-12-09).

The plan departs from the signed design in four places, so the design changes before the code
(Constitution II: Files hasn't shipped). Each change is made in the Penpot page **012 Files —
Graphite** and in [wireframes.md](wireframes.md):

| Change | Why | Exports |
|--------|-----|---------|
| D16: no key on New Folder; Rename `F2`, Delete `Delete`, Up `Cmd+↑` (the board already showed these three); the Accessibility notes' "`F2` or Enter … renames" becomes `F2` only | `Option+Shift+N` is the shell's next-window shortcut (005 FR-025, FR-007); Enter opens (FR-035); research R13 | `desktop-16-files-menu-1440.png` (re-exported); `phone-12-actions-375.png` (re-exported, unchanged: the phone's Actions menu shows no keys) |
| P08 and the Site text row "Code file on a phone" name both `node` and `ts-node` | FR-012 | `phone-08-code-file-375.png` (re-exported) |
| New D21 and P13: the folder shown was deleted elsewhere; Files goes to the nearest folder above and says so in an informing notice; Site text row "Folder gone" | The spec's edge case "Files at a folder that is deleted from the Terminal" | `desktop-21-folder-gone-1440.png`, `phone-13-folder-gone-375.png` (new) |
| New D22 and P14: Files' interface couldn't load; one line in D15's form with Try again; Site text rows "Files couldn't load" and "Try again" | contracts/files-app.md, The bundle (research R1) | `desktop-22-load-failed-1440.png`, `phone-14-load-failed-375.png` (new) |

### Sign-off of the update

- Reviewed mockup version: the Penpot page **012 Files — Graphite**, as exported to `exports/` in
  commit `384d6c9`
- Date: 2026-12-09
- Approved by: Alex Profir (project owner)
- Notes: Approved in chat after a summary of the four changes. The new and changed exports were
  checked; P14 is mostly empty on purpose, as the interface failed to load.

## Design update (T071)

**Status**: Approved (2026-12-10).

D18 and FR-052 ask before Save As replaces an existing file, but the signed design gave that
question no words or board. This update adds them, in the Penpot page **012 Files — Graphite**
and [wireframes.md](wireframes.md):

| Change | Why | Exports |
|--------|-----|---------|
| New D23: Save As would replace a file. A dialog over Save As in D07's form: "Replace `[name]`?", "A file with that name is already in `[folder]`. Replacing it puts your code in its place.", Cancel (focused) and Replace (rose); Site text row "Replace a file (Save As)" | FR-052, tasks.md T071 | `desktop-23-playground-replace-1440.png` (new) |

### Sign-off of the update

- Reviewed mockup version: the Penpot page **012 Files — Graphite**, as exported to `exports/` in
  commit `6dac479`
- Date: 2026-12-10
- Approved by: Alex Profir (project owner)
- Notes: Approved in chat after reviewing the D23 text and export.

## Design update (T108)

**Status**: Approved (2026-12-14).

The spec's Session 2026-12-10 opens each Playground file in a window of its own (FR-050 to
FR-055), so the design gains these states, in the Penpot page **012 Files — Graphite** (a new row
of boards below the phone boards) and in [wireframes.md](wireframes.md):

| Change | Why | Exports |
|--------|-----|---------|
| New D24: the plain Playground beside two file windows, `~/fizzbuzz.ts` and `~/sort.ts · Unsaved changes`, cascaded by the Playground's 64 px offset | FR-050, FR-051, FR-053 | `desktop-24-playground-windows-1440.png` (new) |
| New D25: the dock and the Window menu with three Playground windows: one dock item with its usual open mark; the Window menu lists each window by its title | FR-050, 005 FR-012 as amended (FR-060) | `desktop-25-playground-dock-1440.png` (new) |
| New D26: closing a file window with unsaved changes: D20's question, Save, Don't save, Cancel | FR-055 | `desktop-26-playground-close-unsaved-1440.png` (new) |
| New D27: too many Playground windows: five open, a one-button dialog "Close a Playground window first" | FR-050 | `desktop-27-playground-too-many-1440.png` (new) |
| Site text rows: the window titles, the close question, too many windows, Save As onto a file open with unsaved changes, and a file window's file gone or changed (as Files' rows) | FR-050 to FR-055, the spec's edge cases | none |

For the owner to confirm: D25 keeps one dock item for all Playground windows, and D27 is a
dialog over the front Playground window wherever the file was opened from (the Terminal also
prints its text). The close question keeps D20's signed "Don't save".

### Sign-off of the update

- Reviewed mockup version: the Penpot page **012 Files — Graphite**, as exported to `exports/` in
  commit `ab2302a`
- Date: 2026-12-14
- Approved by: Alex Profir (project owner)
- Notes: Approved in chat after reviewing the four exports, D24 to D27.

## Design update (app icons)

**Status**: Approved (2026-12-14).

| Change | Why | Exports |
|--------|-----|---------|
| Files' icon is a flat orange folder with a sheet of paper on a dark brown tile, in place of the night folder on mint-to-teal | The owner wanted the app icons distinct from each other and closer to a dock's | `desktop-28-app-icons-1440.png`, `phone-15-app-icons-375.png` (new) |

The same exports show the new Terminal and Playground icons, small adjustments to shipped features
recorded in `docs/backlog.md`. The two exports are renders of the built site, not of a Penpot page,
and were made after the icons were coded. Earlier exports still show the old icons.

### Sign-off of the update

- Reviewed mockup version: `desktop-28-app-icons-1440.png` and `phone-15-app-icons-375.png`, as
  added by the commit that adds this section
- Date: 2026-12-14
- Approved by: Alex Profir (project owner)
- Notes: Approved in chat after viewing the two exports: "yes, keep them flat and I approve the
  design".

## Design update (T118)

**Status**: Approved (2026-12-15).

FR-056 makes Reset in a Playground file window reset only the settings, so 008's popup and done
message ("The starting example and the default options come back, and your code is no longer kept
in this browser. Until you edit again, Undo brings your code back." and "The Playground was reset to
the starting example and the default options.") would be untrue there. Two rows join
[wireframes.md](wireframes.md)'s Site text; the popup keeps 008's layout and buttons, so no board
changes and nothing is exported.

| Change | Why | Exports |
|--------|-----|---------|
| Site text: a file window's Reset question, "Reset the settings?" with "The default options come back. The code in this window stays as it is.", buttons Reset and Cancel | FR-056 | none |
| Site text: a file window's Reset done message, "The options were reset to the defaults.", with no Undo | FR-056 | none |

### Sign-off of the update

- Reviewed mockup version: the Penpot page **012 Files — Graphite**, as exported to `exports/`, with
  the two Site text rows above
- Date: 2026-12-15
- Approved by: Alex Profir (project owner)
- Notes: Approved in chat by picking the suggested words in the owner question of 2026-12-15.
