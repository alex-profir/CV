# Data Model: Files

Types are TypeScript, in the modules named. Paths are absolute strings (`/home/guest/notes/todo.txt`)
inside the code; the place is shown as the Terminal's prompt shows it (`~/notes`).

## Visitor's entry (`src/files/store.ts`)

One file or folder the visitor made, under `/home/guest`.

| Field | Type | Rule |
|-------|------|------|
| `path` | string | Under `/home/guest`, never `/home/guest` itself; its parent is home or a visitor's folder |
| `kind` | `'file' \| 'folder'` | |
| `text` | string | Files only. UTF-8 text, or one character per byte when `binary` |
| `binary` | `true` | Files that aren't valid UTF-8 (as the Terminal's `VisitorFiles.binary`) |
| `time` | number | Milliseconds since 1970 of its last change; shown by Files and `ls -l` |

Validation: the name (the path's last part) passes [Names](#names-srcfilesnamests); no two entries share a path;
a folder's entries are removed with it.

## Shared files (`src/files/store.ts`)

The page's one store (research R3).

| Field | Type | Meaning |
|-------|------|---------|
| `entries` | `ReadonlyMap<string, VisitorEntry>` | Every visitor's entry under home |
| `bytes` | number | Their total, UTF-8 (research R15) |
| `version` | number | Bumped by every change, from any source |
| `keeping` | `'kept' \| 'memory' \| 'unreadable'` | `memory`: storage refused a write or can't be read or written (FILES-022); `unreadable`: kept keys couldn't be read (FILES-028) |
| `renamed` | `readonly { from: string; to: string }[]` | Entries moved because the site took their name (FILES-027), until Files shows them |
| `last` | `Change \| null` | The last change, for views following an open file |

State transitions of `keeping`:

```text
(first read) ── all keys valid ──────────────► kept
(first read) ── storage throws on read ──────► memory      (notice D13)
(first read) ── a key invalid ───────────────► unreadable  (notice D15, only site files listed)
kept ────────── a write throws ──────────────► memory      (rolled back to the last whole state; D13)
unreadable ──── Reset my files ──────────────► kept, or memory if the reset's removals throw
memory ──────── (stays for the visit)
```

## Change (`src/files/store.ts`)

What one operation did, applied whole, kept whole (FILES-025).

| Field | Type | Meaning |
|-------|------|---------|
| `source` | `'files' \| 'playground' \| 'terminal' \| 'program' \| 'tab' \| 'reset' \| 'site'` | Who made it; `tab` for another tab, `site` for FILES-027's moves |
| `set` | `readonly VisitorEntry[]` | Entries made or changed |
| `removed` | `readonly string[]` | Paths removed |
| `moved` | `readonly { from: string; to: string }[]` | Renames, so an open file can follow (FILES-017, FILES-054) |

## Kept entry (`localStorage`)

Research R4. Key `cv-files:<path>`, value:

```json
{ "format": 1, "kind": "file", "time": 1765281600000, "text": "Buy bread\n" }
```

`binary: true` beside `text` for a binary file. A folder has no `text`. Any value that doesn't parse,
has another `format`, or a key whose path isn't under home, makes the store `unreadable`.

`cv-files-renamed` holds `[{ "from": "...", "to": "..." }]` until Files has shown them (FILES-027).

## Terminal additions (`src/apps/terminal/shell/protocol.ts`)

- `VisitorFiles` gains `times: Readonly<Record<string, number>>`, every entry's time (research R6).
- `ToWorker` gains `{ type: 'files'; files: VisitorFiles; emptyTmp: boolean }`, answered with
  `ready`: home's visitor entries become `files`'s, `/tmp` is kept unless `emptyTmp`.
- The session keeps `base`, the `VisitorFiles` the worker had before its current request, and the
  store `version` it last synced.

## Program additions (`src/apps/terminal/program/messages.ts`)

- Page to runtime: `{ type: 'files'; changes: FileChanges }`, the store's changes while it runs.
- Runtime to page: its `FileChanges` ride with each output batch, as they happen (research R7).
- `FileChange` gains `time` on file changes.

## Site tree (reused)

The Terminal's `Folder` and `FsNode` (`src/apps/terminal/engine/files.ts`), built by `buildFileSystem` from the
CV document and the spec list (research R9). Read only for every app.

## File kind (`src/files/kinds.ts`)

`'folder' | 'cv' | 'spec' | 'code' | 'text'`, from where the entry is and its name (research R9):

| Kind | Which |
|------|-------|
| `folder` | Any folder |
| `cv` | `cv.json`, `about`, `contact`, `skills`, `languages`, `interests`, each file in `work`, `projects`, `education` |
| `spec` | Each file in `specs` |
| `code` | A name ending `.ts`, `.mts`, `.cts`, `.js`, `.mjs` or `.cjs` |
| `text` | Anything else, `readme` and the visitor's other files |

## Open target (`src/files/kinds.ts`)

Where an entry opens (FILES-010 to FILES-014, research R11):

```ts
type OpenTarget =
  | { app: 'files'; folder: string; file?: string }          // a folder, or a file in the preview
  | { app: 'cv'; section?: string; index?: number }           // no section: the start (cv.json)
  | { app: 'playground'; path: string };                       // desktop only
```

## Files view (Files' bundle)

One per page, outside React, so minimizing, Show specs and a shell switch keep it (SHELL-002):

| Field | Type | Meaning |
|-------|------|---------|
| `folder` | string | The place shown; home at first |
| `selected` | string \| null | The selected entry's path |
| `naming` | `{ path; typed; refusal? } \| null` | The name field (FILES-030, FILES-033) |
| `preview` | `Preview \| null` | The open file |
| `dialog` | `'delete' \| 'reset' \| 'unsaved' \| 'save-as' \| null` | With what it asks about |
| `notice` | `Notice \| null` | One at a time, D10 to D15 |
| `pending` | the move an `unsaved` dialog holds back | Run after Save or Don't save |

`Preview`: `{ path: string | null; kind; text; draft: string | null; state: 'saved' | 'unsaved' |
'changed' | 'gone' }`. `draft` is null for read-only kinds (FILES-013, FILES-034). `path` is null after the
file is gone (FILES-017). Transitions:

```text
saved ── typing ───────────────────► unsaved
unsaved ── Save (fits) ────────────► saved                  (announced "Saved [name]")
unsaved ── Save (over 1 MB) ───────► unsaved                (notice D10)
saved ── changed elsewhere ────────► saved                  (takes the new text)
unsaved ── changed elsewhere ──────► changed                (notice D12)
any ── renamed elsewhere ──────────► same state, new path
any ── deleted or reset ───────────► gone (path null)       (notice D11; Save asks name and folder)
```

## Playground open file (`src/apps/playground/session.ts`)

`file: { path: string; saved: string; readOnly: boolean } | null`. Unsaved when the editor's text
differs from `saved`. Kept with the code: the Playground's record `{ format: 1, code, options }` becomes
`{ format: 2, code, options, drafts }`, `drafts` mapping a file's path to its unsaved text
(contracts/playground.md Kept code). Transitions follow the Preview's, with Save As in place of the
name-and-folder dialog and FILES-055's question before anything replaces unsaved text.

## Spec text (`assets/specs-<hash>.json`)

`Readonly<Record<string, string>>`, a spec's file name, such as `terminal.md`, to its text, for every entry of the
spec list (research R10). Not part of the visitor's files or the space.

## Names (`src/files/names.ts`)

Refusals, in the order checked (FILES-033): `empty`, `dots` (`.` or `..`), `slash` (holds `/` or NUL),
`long` (over 255), `taken`. Each maps to its site text in the wireframes. New names and the FILES-027
suffix follow research R8.
