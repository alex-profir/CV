# Design Review: The TypeScript Playground

**Status**: Approved (mockup `1188830`). Amended 2026-10-30, extended 2026-10-31 (mockup `7d141a4`), and amended again 2026-10-31 (`wireframes.md` at `e24316a`): the amendments at the end are approved, the third signed 2026-10-31.

<!--
  Status moves from Draft to Approved only when the project owner signs off the design.
  Until then, no code is written for this feature.
-->

**Design**: a local mockup.
The Playground sits in the shell as it is today: the shell's Graphite desktop and mobile shell, with
the Terminal in the dock and the inspector's spec view. Its own look is a dark code surface in the shell's
colors, with the site's three fonts.

## What is reviewed

| Artifact | File |
|----------|------|
| Wireframes: every desktop and mobile state, the design values the spec leaves to the design, the compiler options, the examples, the keys, accessibility and site text | [wireframes.md](wireframes.md) |
| Exports: desktop at 1440 × 900, 24 states | `exports/desktop-*-1440.png` |
| Exports: phone at 375 × 812 (home, best on a desktop, a shared link), 320 × 568 (best on a desktop, a shared link) and 812 × 375 (best on a desktop, landscape) | `exports/phone-*.png` |
| Penpot file | None: the design is a local mockup |

## Design decisions

- **Name and icon**: **Playground**, after the CV app and the Terminal. The icon is braces around
  a play mark in night, on an amber-to-rose tile with the shell's 14 px corners. It is drawn for
  this site and copies no TypeScript, VS Code or Playground logo.
- **Window**: 1040 × 648 px, opened 64 px below the window in front and 40 px inside the right
  edge, so the CV window's title bar and app bar stay visible behind it.
- **Layout**: a toolbar (Run, Stop, then Examples, Options and Share, with the run's state at the
  right), any message under it, the editor on the left and a 400 px pane column on the right, and
  a status bar with the cursor's place, the error count and `TypeScript [version]`. Narrower than
  720 px, the panes go under the editor and the tools show only their glyphs.
- **Panes**: tabs in the pane column, JavaScript open first. Compiler options replace the pane
  column while open, so the editor stays in view as options change.
- **Popups and messages**: messages are one line under the toolbar with a glyph and a colored
  edge. Popups (stuck, Reset, Keys) dim only the Playground's window.
- **Editor**: JetBrains Mono 13 px on 20 px lines, a mint bar cursor, a wavy underline for errors
  and warnings, and the cursor line's message after the code. Hover cards, suggestions, quick
  fixes, the rename field and the command palette are the shell's raised panels.
- **Color and contrast** on the code surface (`#1b1c24`): code text 14.4:1, keywords 5.7:1, types
  11.5:1, functions 8.5:1, properties 10.4:1, strings 9.0:1, numbers 11.8:1, comments and line
  numbers 6.8:1. On the pane column (`#20212a`) the lowest is keywords at 5.4:1 and secondary text
  6.4:1; on raised panels (`#262732`), keywords 5.0:1. Night on the periwinkle Run and Share link
  buttons is 9.7:1, on the rose Stop and Reset 10.3:1. Text on the selection band is 8.4:1; rose
  on the error band 6.0:1. The focus outline is 8.5:1 on the code surface.
- **States without color**: errors are wavy underlines and crosses, warnings triangles; log levels
  are words with glyphs; the run's state is words with a dot, tick or square; the chosen tab,
  suggestion, fix and example have a 2 px edge as well as a band.
- **Compiler options**: `target` ES2022 and strict on with all its checks, the other checks off,
  `declaration` and `useDefineForClassFields` on. Options for modules, files, packages and JSX
  aren't offered (PLAY-024).
- **CV data**: `cv`, typed `Resume`, with no import. Three CV examples read it.
- **Keys**: VS Code's for the visitor's system. Run is `Cmd+Enter`, as the official Playground's.
  The command palette lists only F1, since Firefox keeps `Shift+Cmd+P`. Suggestions also take
  `Option+Escape` on a Mac. Format Document keeps `Shift+Option+F` .
- **Phone**: one centered screen with the icon, a heading, a paragraph, Share link and Copy link.
  From a shared link, the heading says the link holds code and nothing runs.
- **New tokens**: two base colors are new, both translucent washes of existing ones.

## Not reviewed here

- **The shell without the two shortcuts** (SHELL-063, SHELL-065): its updated wireframes, the shell's list of shortcuts in About
  this site and the shell's review sign-off come in the same pull request. The
  Playground menu above already shows Minimize and Maximize with no shortcut.
- **`open playground` in the Terminal** (TERM-014) changes only the Terminal's text, `open playground` and `help`, so
  it has no design of its own.

## Original look (PLAY-068)

- [x] The Playground's look is the site's own. Its colors, toolbar, panes, messages, popups, icon
  and phone screen are drawn for this site in its tokens. It doesn't copy the official TypeScript
  Playground's look: not its header, its blue, its layout of tabs and sidebar, its logo or its
  editor theme. The editor works like VS Code, as the spec asks, but uses the site's own colors.

## Sign-off

- Reviewed mockup version: local mockup, commit `1188830`
- Date: 2026-10-29
- Approved by: Alex Profir (project owner)
- Notes: Approved on review of the exports, with every recommended design value as drawn,
  and the owner confirms the look is original as recorded above. Changes found later are made as
  amendments.

## Amendment of 2026-10-30, extended 2026-10-31: approved

A second look at the build found site text and states added or needed since the sign-off. These
are drawn in `wireframes.md` and in the new exports below. The rows not marked
Built waited for the owner's signature, given 2026-10-31. The rows marked Built are already in the code, ahead
of the gate. On 2026-10-31 every string of `siteText.playground` was compared with the design,
leaving out plural forms and `{}` values, and what was missing added here, so one signature
covers it.

| Change | Why | Export | Code |
|--------|-----|--------|------|
| The Playground stopped showing, with Try again | A failure while drawing stays in the window (PLAY-039, PLAY-040) | `desktop-25-contained-1440.png` | Built |
| The `closed` note | `close()` ends the run and says why (PLAY-045, PLAY-048) | `desktop-29-worker-closed-1440.png` | Built |
| The note for JavaScript that can't be read, and the parser's message | "Stopped unexpectedly" gave no reason (PLAY-033, PLAY-035) | `desktop-28-cant-parse-1440.png` | Built, noted 2026-11-02 |
| The download stopped: the size is added | PLAY-011 requires it | `desktop-26-download-stopped-1440.png` | Built, noted 2026-11-02 |
| TypeScript won't open: a state of its own | "Arrived only in part" is untrue there (PLAY-011) | `desktop-27-wont-open-1440.png` | Built, noted 2026-11-02 |
| Share with… beside the desktop's link field | PLAY-052 offers the device's sharing | `desktop-30-link-field-1440.png` | Built, noted 2026-11-02 |
| The phone's link field | PLAY-052's field, missing on the phone | `phone-4-link-field-375.png`, `-320.png` | Built, noted 2026-11-02 |
| A run the browser ends: "Stopped unexpectedly", "Ran out of memory" | Built since the sign-off, drawn nowhere (PLAY-045) | `desktop-31-crashed-1440.png`, `desktop-32-out-of-memory-1440.png` | Built |
| The empty Logs pane | The same | `desktop-33-no-logs-1440.png` | Built |
| `[circular]`, `(anonymous)`, `confirm`'s note | The same (PLAY-034, PLAY-043) | `desktop-34-log-values-1440.png` | Built |
| "The Playground was reset…", "Code copied.", kept code's unknown option | The same (PLAY-080, PLAY-055, PLAY-019) | `desktop-35-reset-done-1440.png`, `desktop-36-code-copied-1440.png`, `desktop-37-kept-options-1440.png` | Built |
| "Every option is at its default." | The same (PLAY-025) | `desktop-38-options-default-1440.png` | Built |
| The whole list of keys, with the names as built, the second paragraph and the notes | `desktop-11` draws fewer commands under earlier names (PLAY-085) | `desktop-39-keys-all-1440.png` | Built |
| The phone says the code is too long for a link | "Code copied." alone can be taken for the link (PLAY-055, PLAY-059) | `phone-5-too-long-375.png`, `-320.png` | Built, noted 2026-11-02 |
| JavaScript only the browser refuses: the same note as `desktop-28`, with the browser's message | It ended as "Stopped unexpectedly" (PLAY-032, PLAY-035) | Words in `wireframes.md` | Built, noted 2026-11-02 |
| Several messages due at once show in turn; what a reload brings after a failed write | One notice replaced another; the code stopped being kept (PLAY-019) | Words in `wireframes.md` | Built, no new words |
| Names and announcements: toolbar, log's line, panel's close, status bar, editor on Windows and Linux, the download's and the run's announcements | Site text heard, not seen, and nowhere in the design (PLAY-063 to PLAY-066) | Listed under Site text in `wireframes.md` | Built |

The accessibility check gains the contained state when it can be reached by real input.

### Sign-off of the amendment

- Reviewed mockup version: local mockup and `wireframes.md`, commit `7d141a4`
- Date: 2026-10-31
- Approved by: Alex Profir (project owner)
- Notes: Approved as drawn, every row of the table above, including the rows already built.

## Second amendment of 2026-10-31: approved

Signed below. Nothing here is built except where it says so. Noted 2026-11-02: it has all been built since.

| Change | Why | Export | Code |
|--------|-----|--------|------|
| The list of keys holds every key, in groups, with the words in `wireframes.md` under "The list of keys" | PLAY-085 says every key and lists 29 of about 75; three commands had no key at all (PLAY-084) | `desktop-39-keys-all-1440.png`, redrawn from the table | Built |
| The desktop's Copy the code says the clipboard refused, in the phone's signed words | The button seemed to do nothing (PLAY-055) | `desktop-40-code-refused-1440.png` | Built, no new words |

An owner decision comes with the first row: Monaco leaves Go to definition, Peek definition, Every use, Quick
fixes and Tab moves focus out of the command palette on every system, against PLAY-085's "every editor
command". The recommendation is to amend PLAY-085 to say the palette holds what the editor offers it
and the list holds every key, rather than rebuild Monaco's palette. Decided 2026-10-31: PLAY-085 is
amended so, as recommended.

### Sign-off of the second amendment

- Reviewed version: the rows above and `wireframes.md`'s "The list of keys", at commit `e24316a`
- Date: 2026-10-31
- Approved by: Alex Profir (project owner)
- Notes: Approved as proposed. `desktop-39-keys-all-1440.png` is redrawn from the agreed table, and
  the message for a refused Copy code gets its export; neither changes the agreed words.

## Third amendment of 2026-10-31: approved

No row was built before the signature below.

| Change | Why | Export | Code |
|--------|-----|--------|------|
| Undo on the broken link's message, where the Playground held the visitor's code | The first key after a broken link overwrites kept code, and the message offers no way back (PLAY-019, PLAY-056) | `desktop-41-broken-link-undo-1440.png` | Built |
| Eighteen more rows in the list of keys, under Monaco's own names, in the groups already signed: Create Folding Range from Selection · Delete All Left · Delete All Right · Find Next · Find Previous · Find with Selection · Fold All Block Comments · Fold All Except Selected · Fold All Regions · Go to Next Problem (Error, Warning, Info) · Go to Previous Problem (Error, Warning, Info) · Insert Line Below · Join Lines · Move Last Selection to Next Find Match · Remove Manual Folding Ranges · Toggle Fold Recursively · Transpose Letters · Unfold All Except Selected | Monaco binds keys to these and the signed table doesn't name them, so the list isn't yet "every key" (PLAY-085). `keys.test.ts` holds them as `OUTSIDE_THE_TABLE` | Words here; `desktop-39` redrawn | Built but Insert Line Below |
| The list's last line, "Every command is in the command palette, F1, with its key." | Untrue since PLAY-085's amendment: five commands aren't in the palette. Proposed: "The command palette, F1, lists the commands the editor offers it, with their keys." | Words here | Built |
| The Declarations pane's sentence when `noEmitOnError` is off and TypeScript can't write declarations: "No declarations: they can't be written for this code. The Errors pane says why." | The pane now blames `noEmitOnError`, "on and the code has errors", with the option off (PLAY-023) | `desktop-42-no-declarations-1440.png` | Built |

### Sign-off of the third amendment

- Reviewed version: the four rows above, with `desktop-41-broken-link-undo-1440.png` and `desktop-42-no-declarations-1440.png`, at commit `b6de427`
- Date: 2026-10-31
- Approved by: Alex Profir (project owner)
- Notes: Approved as proposed, including the list's new last line: "The command palette, F1, lists the commands the editor offers it, with their keys."

## Built without a signature

Found while building the third amendment's rows. Built on 2026-11-02, after the Playground shipped, as a small adjustment since it adds a row to the list and changes no layout. `desktop-39` stays as signed; `docs/backlog.md` records the difference.

| Change | Why | Export | Code |
|--------|-----|--------|------|
| Insert Line Below gets its own key, `Cmd+K Enter` (`Ctrl+K Enter` on Windows and Linux), with the note "Not VS Code's key: Run takes {key}." | The signed row can't be built true as it stands. Monaco's key for it, `Cmd+Enter`, is Run's (PLAY-083), so pressing it never inserts a line, while the palette still shows it there. PLAY-084 wants a taken key replaced, and none of the four signed notes says why this one differs. Recommended. The other way: leave the command out of the list and take the key off it, so the palette shows it with none, against PLAY-084's "MUST get another key" | Words here; `desktop-39` not redrawn | Built |
