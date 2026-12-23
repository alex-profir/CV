# Contract: the Playground's files (desktop)

Amends the Playground's `contracts/shell.md` and its kept code (playground data-model.md Kept code).

## Menu (FILES-050)

Before Examples, as D17 places them:

| Item | Mac | Other | Disabled when |
|------|-----|-------|---------------|
| Open… | `Cmd+O` | `Ctrl+O` | The engine isn't ready |
| Save | `Cmd+S` | `Ctrl+S` | The engine isn't ready |
| Save As… | `Shift+Cmd+S` | `Ctrl+Shift+S` | The engine isn't ready |

The keys are bound in the editor and in the window, and listed in the Playground's list of keys
(PLAY-085). Research R13's probe decides any key a browser keeps.

## Title (FILES-051, FILES-053)

| State | Title |
|-------|-------|
| No file | `Playground` |
| A file, saved | `~/fizzbuzz.ts` |
| A file, unsaved | `~/fizzbuzz.ts · Unsaved changes` |

No site file is a code file today (`cv.json` is JSON). FILES-051's read-only case is still built: a site
code file would open read only, show its path, and Save would act as Save As (FILES-052).

## Dialogs (picker bundle)

- **Open**: the place, folders and code files from home, site folders included with D19's lock; Open
  or Cancel.
- **Save As**: the place, folders and files, a name field starting at `untitled.ts`; refuses names as
  FILES-033 and site folders as FILES-034, in the field's message; asks before replacing an existing file.
- **Unsaved question** (D20): Save, Don't save, Cancel, in the Playground's window, before Open, an
  example, a shared link, Reset, or a file opened from Files or the Terminal replaces unsaved text.

## Kept code

`localStorage['cv-playground']`, format 2 since 2026-12-14:
`{ "format": 2, "code": "...", "options": {...}, "drafts": { "/home/guest/fizzbuzz.ts": "..." } }`.
`code` is the plain Playground's code; `drafts` holds each file's unsaved text by its path (FILES-053).
A page of the Playground ignores format 2 as an unknown format and starts from the starting code.

- **On reload**: no Playground window holds a file (FILES-053). Opening a file with a draft shows the
  draft, marked unsaved, with the file's text as saved.
- **Dropped**: a draft whose file no longer exists, or whose text equals the file's, when the
  Playground reads or writes the record; a file's draft when its window discards its changes
  (FILES-055), as when a shared link or Reset closes the file after Don't save.
- **Save As in the plain Playground**: the window becomes the file's, and `code` goes back to the
  starting code (FILES-052).
- **Format 1** (`{ "format": 1, "code", "options", "file"? }`), read once: with a `file` that
  exists, `code` becomes that file's draft when it differs from the file's text, and the plain
  Playground starts from the starting code; with a `file` that is gone, or none, `code` stays the
  plain code, so nothing is lost. The next write is format 2.

