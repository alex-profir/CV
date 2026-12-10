# Contract: the Playground's files (desktop)

Amends 008's `contracts/shell.md` and its kept code (008 data-model.md Kept code).

## Menu (FR-050)

Before Examples, as D17 places them:

| Item | Mac | Other | Disabled when |
|------|-----|-------|---------------|
| Open… | `Cmd+O` | `Ctrl+O` | The engine isn't ready |
| Save | `Cmd+S` | `Ctrl+S` | The engine isn't ready |
| Save As… | `Shift+Cmd+S` | `Ctrl+Shift+S` | The engine isn't ready |

The keys are bound in the editor and in the window, and listed in the Playground's list of keys
(008 FR-085). Research R13's probe decides any key a browser keeps.

## Title (FR-051, FR-053)

| State | Title |
|-------|-------|
| No file | `Playground` |
| A file, saved | `~/fizzbuzz.ts` |
| A file, unsaved | `~/fizzbuzz.ts · Unsaved changes` |

No site file is a code file today (`cv.json` is JSON). FR-051's read-only case is still built: a site
code file would open read only, show its path, and Save would act as Save As (FR-052).

## Dialogs (picker bundle)

- **Open**: the place, folders and code files from home, site folders included with D19's lock; Open
  or Cancel.
- **Save As**: the place, folders and files, a name field starting at `untitled.ts`; refuses names as
  FR-033 and site folders as FR-034, in the field's message; asks before replacing an existing file.
- **Unsaved question** (D20): Save, Don't save, Cancel, in the Playground's window, before Open, an
  example, a shared link, Reset, or a file opened from Files or the Terminal replaces unsaved text.

## Kept code

`localStorage['cv-playground']`: `{ "format": 1, "code": "...", "options": {...}, "file"?: "/home/guest/fizzbuzz.ts" }`.
A page without this feature ignores `file`. On reload:

| Kept `file` | Then |
|-------------|------|
| None | As 008 |
| A file that exists | Its path in the title; unsaved if `code` differs from its text |
| Gone | No file; the editor keeps `code`, unsaved, with FR-054's deleted message |

A shared link opens with no file and leaves `file` out of the kept record; Reset (008 FR-080) does the
same and writes no file (FR-056).
