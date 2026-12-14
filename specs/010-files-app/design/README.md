# Design notes: Files

The design is the Penpot page **012 Files — Graphite**, in the site's Penpot file (file id
`b035a999-a5cc-811a-8009-11e33aed4b39`, the file the owner imported into the local Penpot on
2026-12-09). Its exports are in [exports/](exports/), one PNG per board, at 1× scale.
[wireframes.md](wireframes.md) holds the structure, the design values the spec leaves to the design
and the site text.

The shell around Files is the site's own: the menu bar, the windows, the dock and the mobile
header are drawn from 005's Graphite look and the tokens in `packages/tokens`, with the dock and
the home screen showing the Terminal and the Playground beside the CV app and Files.

## Exports

Desktop, 1440 × 900:

| State | Export |
|-------|--------|
| D01 · The home folder | `desktop-01-home-1440.png` |
| D02 · Inside a folder | `desktop-02-folder-1440.png` |
| D03 · A spec's full text | `desktop-03-spec-text-1440.png` |
| D04 · A text file, unsaved | `desktop-04-text-unsaved-1440.png` |
| D05 · New File being named | `desktop-05-new-file-1440.png` |
| D06 · A refused name | `desktop-06-refused-name-1440.png` |
| D07 · Delete a folder | `desktop-07-delete-folder-1440.png` |
| D08 · Reset my files | `desktop-08-reset-1440.png` |
| D09 · Leaving a file with unsaved changes | `desktop-09-unsaved-question-1440.png` |
| D10 · A save that doesn't fit | `desktop-10-save-too-big-1440.png` |
| D11 · The open file was deleted elsewhere | `desktop-11-file-gone-1440.png` |
| D12 · The open file changed elsewhere | `desktop-12-file-changed-1440.png` |
| D13 · Files can't be kept | `desktop-13-not-kept-1440.png` |
| D14 · A name changed by a new site version | `desktop-14-names-changed-1440.png` |
| D15 · Kept files can't be read | `desktop-15-unreadable-1440.png` |
| D16 · The Files menu | `desktop-16-files-menu-1440.png` |
| D17 · The Playground menu with Open, Save and Save As | `desktop-17-playground-menu-1440.png` |
| D18 · The Playground, Save As | `desktop-18-playground-save-as-1440.png` |
| D19 · The Playground, Open | `desktop-19-playground-open-1440.png` |
| D20 · Unsaved changes in the Playground | `desktop-20-playground-unsaved-1440.png` |
| D21 · The folder shown was deleted elsewhere (T104) | `desktop-21-folder-gone-1440.png` |
| D22 · Files couldn't load (T104) | `desktop-22-load-failed-1440.png` |
| D23 · Save As would replace a file (T071) | `desktop-23-playground-replace-1440.png` |
| D24 · The plain Playground beside two file windows (T108) | `desktop-24-playground-windows-1440.png` |
| D25 · The dock and the Window menu with three Playground windows (T108) | `desktop-25-playground-dock-1440.png` |
| D26 · Closing a file window with unsaved changes (T108) | `desktop-26-playground-close-unsaved-1440.png` |
| D27 · Too many Playground windows (T108) | `desktop-27-playground-too-many-1440.png` |

Phone, 375 × 812 unless the name says otherwise:

| State | Export |
|-------|--------|
| P01 · The home screen | `phone-01-home-screen-375.png` |
| P02 · The home folder | `phone-02-home-folder-375.png`, `-320.png` (320 × 568), `-landscape-812.png` (812 × 375) |
| P03 · Inside a folder | `phone-03-folder-375.png` |
| P04 · A spec's full text | `phone-04-spec-text-375.png` |
| P05 · A text file, unsaved | `phone-05-text-unsaved-375.png`, `-320.png` (320 × 568) |
| P06 · New File being named | `phone-06-new-file-375.png` |
| P07 · Delete a folder | `phone-07-delete-folder-375.png` |
| P08 · A code file, read only | `phone-08-code-file-375.png` |
| P09 · Reset my files | `phone-09-reset-375.png` |
| P10 · Files can't be kept | `phone-10-not-kept-375.png` |
| P11 · Leaving a file with unsaved changes | `phone-11-unsaved-question-375.png` |
| P12 · The Actions menu | `phone-12-actions-375.png` |
| P13 · The folder shown was deleted elsewhere (T104) | `phone-13-folder-gone-375.png` |
| P14 · Files couldn't load (T104) | `phone-14-load-failed-375.png` |

States the wireframes describe that share a board's layout with another one are shown once:
the notices of D10 to D15 appear in full on the desktop and, as P10, on the phone; D14 and D15
differ only in their text and the files listed, and the phone shows them the same way.

## Sample data

- The CV entries' names (`independent-contractor`, `moredevs`) and the spec folder names are the
  real ones, in the order the Terminal lists them (006 FR-043, FR-044).
- The visitor's files (`notes/`, `todo.txt`, `fizzbuzz.ts`, `hello.js`), their sizes and dates, the
  `38 KB of 1 MB used` and the count of 72 active requirements are stand-ins.
- The spec text in D03 and P04 is the start of this spec, as the preview would show it.
- The CV window behind Files is a stand-in for the built `/cv`, as in 005's design.

## Proposed tokens

The design needs these values the token export doesn't hold yet. Once the design is approved the
plan adds them to `packages/tokens/penpot/tokens.json`, in Penpot's form, under names that follow
the existing ones. Every color refers to a base color except the new base colors.

| Token | Value | Used for |
|-------|-------|----------|
| `color.base.umber` | `#46291a` | Files' icon tile (new base color) |
| `color.base.ochre` | `#e8801c` | The back of the icon's folder (new base color) |
| `color.base.tangerine` | `#ffa53d` | The front of the icon's folder (new base color) |
| `color.icon.files-tile` | `{color.base.umber}` | Files' icon tile |
| `color.icon.files-back` | `{color.base.ochre}` | The folder's back |
| `color.icon.files-front` | `{color.base.tangerine}` | The folder's front |
| `color.icon.files-paper` | `{color.base.white}` | The sheet in the folder |
| `size.files.window-width` | 880px | Files' window |
| `size.files.window-height` | 580px | Files' window |
| `size.files.row` | 32px | A list row on desktop |
| `size.files.row-touch` | 44px | A list row and every button on a phone |
| `size.files.list` | 320px | The list's width beside the preview |
| `size.files.dialog` | 400px | Files' dialogs |
| `size.files.pick-dialog` | 520px | The Playground's Open and Save As dialogs |
| `size.files.space-bar` | 96px | The space meter |

Colors for read only, unsaved, full and the notices reuse the shell's: periwinkle, amber, rose and
mint. The code surface is the Playground's `color.base.carbon`.

## Notes for review

- D05, D06, D13 and D14 show the list scrolled, with a scroll bar, because the home folder holds
  more rows than the window; the real list scrolls to keep the row being named in view.
- The Playground in D17 to D20 is drawn from 008's design, with the title and menu that this
  feature adds. Its panes are 008's.
- D18's Save As dialog has room below the name field for a refusal's message (FR-033, FR-034).
