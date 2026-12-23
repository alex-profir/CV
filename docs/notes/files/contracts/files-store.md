# Contract: the shared file system

`packages/web/src/files/store.ts`, in the `os` script. Types in [data-model.md](../data-model.md).

## Reading

```ts
type FilesStore = {
  // Reads storage on the first call in a visit (FILES-027's moves included), never before.
  get(): SharedFiles;
  subscribe(listener: () => void): () => void;
  // The visitor's entries directly in `folder`, in the Terminal's order (research R8).
  list(folder: string): readonly VisitorEntry[];
  entry(path: string): VisitorEntry | null;
};
```

`get()` is what `useSyncExternalStore` reads; a new object after every change.

## Changing

Every operation checks, then changes everything or nothing, writes storage (research R4), bumps
`version`, sets `last` and tells subscribers once.

```ts
type Refusal = 'empty' | 'dots' | 'slash' | 'long' | 'taken' | 'protected' | 'missing' | 'full';
type Outcome = { ok: true; change: Change } | { ok: false; refusal: Refusal };

makeFolder(parent: string, name: string): Outcome;
makeFile(parent: string, name: string, text?: string): Outcome;
write(path: string, text: string): Outcome;        // an existing file, or a new one in an existing folder
rename(path: string, name: string): Outcome;       // same folder
remove(path: string): Outcome;                     // a folder with all it holds
reset(): Change;                                   // FILES-026: every entry, and every `cv-files:` key
// From the Terminal's session and programs: already checked by the worker (research R6, R7).
apply(change: Omit<Change, 'source'>, source: 'terminal' | 'program'): void;
seenRenamed(): void;                               // FILES-027: Files showed them
```

- `protected`: the folder is a site folder, or the path is a site entry (FILES-034).
- `full`: the visitor's bytes plus `/tmp`'s, as the Terminal session reports them, would pass 1 MB
  (FILES-023).
- Names are checked by `names.ts` (research R8); `taken` folds against the site's names in that folder,
  which the caller passes in, as the store holds no site files.

## Other tabs

A `storage` event for a `cv-files:` key becomes a `Change` with `source: 'tab'` (research R5). A
`storage` event with a null key (the store cleared elsewhere) empties the store.

## What a subscriber may rely on

- Within one page, a change is in `get()` before the operation returns, and every subscriber is told
  before the next task runs (FILES-024).
- In another tab, a subscriber is told when the browser fires `storage`, well within 2 s (FILES-025).
- No request carries an entry or a path (FILES-021): the store has no network code, and the site check's
  request log proves it (FILES-021).
