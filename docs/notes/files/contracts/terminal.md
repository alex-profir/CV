# Contract: the Terminal on the shared files

Amends the Terminal's `contracts/shell-worker.md` and the Terminal's programs' `contracts/program.md`.

## `open` (FILES-041, amends TERM-014)

```text
open cv | playground | about | files     the app, or About this site, as before; `files` at home
open <path>                              any other single word, resolved from the working folder
```

| Resolved | Effect | Output |
|----------|--------|--------|
| A folder under home | `{ kind: 'open', view: 'files', target: { app: 'files', folder } }` | Nothing |
| A file under home | `{ kind: 'open', view, target }` from `kinds.ts`, `view` the target's app | Nothing |
| Nothing there | none | TERM-048's reply naming the path, then the list of names `open` accepts |
| Outside home, `/tmp` included | none | The list of names `open` accepts, as an unknown name gets today |

An app name wins over a file of the same name: `open about` is About this site, `open ./about` the
file. Tab completion offers the app names and paths after `open`.

## Worker messages (amends terminal contracts/shell-worker.md)

| Message | Direction | Change |
|---------|-----------|--------|
| `files` | page → worker | New: `{ files: VisitorFiles, emptyTmp: boolean }`. Replaces the visitor's entries under home, keeps `/tmp` unless `emptyTmp`; answered `ready` |
| `restore` | page → worker | `files` now holds the store's home and the session's `/tmp` |
| `reset` | page → worker | Unchanged in the worker; the session no longer clears the store with it |
| `result`, `wrote`, `applied` | worker → page | `files.times` added |
| `ready` | worker → page | After `start`, `site` lists the protected paths under home, so the session tells the store the site's names before its first read (FILES-027), whether or not Files has loaded |

The session sends `files` before `run`, `complete`, `write` or a program when the store's `version`
isn't the one the worker last had, and compares every answer's `files` with its `base` (research R6).

## Program messages (amends terminal-node contracts/program.md)

| Message | Direction | Change |
|---------|-----------|--------|
| `files` | page → runtime | New: the store's changes while the program runs; applied before its next file call returns |
| Output batch | runtime → page | Carries the file changes made since the last batch |
| End | runtime → page | `changes` is what no batch carried yet |
| `close` | page → runtime | Its changes under home are kept (research R7); `/tmp`'s are not |
