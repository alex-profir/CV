# Contract: the Files app

## Declaration (`src/apps/files/app.tsx`, in the `os` script)

```ts
export const filesApp: App = {
  id: 'files',
  name: siteText.os.views.files,          // "Files"
  shells: ['desktop', 'mobile'],
  needsNetwork: false,
  Icon: FilesIcon,                         // the design's orange folder
  Content: FilesLoader,                    // imports the bundle on first render (research R1)
  focusOnOpen: '.files [data-focus-home]', // the list
  menuItems: [/* New Folder, New File, Rename (F2), Delete (Delete), Up, Home, Reset my files… */],
  onClose: closeFiles,                     // asks first with unsaved text (FILES-016)
};
```

`APPS` becomes `[cvApp, terminalApp, playgroundApp, filesApp]`, the design's order (FILES-001). os-core's
`ViewId` gains `'files'`, and its reducer places Files' window with `filesWidth`, `filesHeight`,
`filesMargin` and `filesOffset` as it places the Playground's (design: 880 × 580, 40 px in from the
right, 64 px below the window in front). `AppOs.open` becomes `open(view, target?)` with
`view: 'cv' | 'playground' | 'about' | 'files'` and an `OpenTarget` (data-model.md).

The menu items run through the bundle's controller once it has loaded; before that, Files isn't open
and its menu isn't shown.

`onClose` may hold the close: it returns `'wait'` while the unsaved question shows, and the shell
closes the window when the question is answered with Save or Don't save. This is the one change to
the shell's `App` type besides `open`.

## The bundle (`assets/files-<hash>.js`)

```ts
// The bundle's one export.
export function mount(host: FilesHost): {
  Files: (props: AppProps & { target: OpenTarget | null }) => ReactNode;
  controller: FilesController;    // the menu items' actions, and `canClose()`
};

type FilesHost = {
  react: typeof import('react');               // the os script's React
  jsx: typeof import('react/jsx-runtime');
  store: FilesStore;                            // contracts/files-store.md
  announce(text: string): void;                 // the shell's announcer
  open(view: ViewId, target?: OpenTarget): void;
  tmpBytes(): number;                           // the Terminal session's /tmp, for the space (FILES-023)
  mac: boolean;
};
```

- The loader imports the address in `#os`'s `data-files`, adds the `<link>` named in
  `data-files-style` and waits for it, calls `mount` once per page and renders `Files`.
- The bundle fetches the specs' text itself, once, from `#os`'s `data-spec-text` (moved out of the
  host to save `os` bytes for the Playground's files).
- The bundle's `react` and `react/jsx-runtime` resolve to `src/apps/files/host-react.ts`, whose
  exports are live bindings filled by `mount` before the first render. The build fails if the bundle
  holds React's own code (it would carry `react.transitional.element`'s symbol text).
- A failed import (first visit, the network gone) shows one line in D15's notice form, "Files couldn't
  load.", with Try again; the rest of the shell is untouched.

The picker bundle (`assets/picker-<hash>.js`, `data-picker`) has the same `mount` and host, and
returns `{ Open, SaveAs }` dialogs for the Playground (research R2).

## Opening (FILES-010 to FILES-014)

`kinds.ts` gives an entry's kind and `OpenTarget` (data-model.md). Files opens:

| Entry | Desktop | Phone |
|-------|---------|-------|
| Folder | Files at it | Files at it |
| `cv` | The CV app at its section or entry, heading focused and announced; `cv.json` at the start | Same, full screen |
| `spec` | The preview: heading as `cat` shows it, then the full text, read only | Same |
| `code` | The Playground, holding the file (FILES-051) | The preview, read only, with D-P08's line |
| `text`, site's | The preview, read only | Same |
| `text`, visitor's | The preview, in the editor | Same |

## Keys

Research R13. Every key works only with focus in the element it acts on; the menu shows F2, Delete
and the Up key.

## `data-req` targets

| Element | `data-req` |
|---------|------------|
| Files' root in the window or full-screen view | `FILES-001 FILES-003` |
| The list | `FILES-002 FILES-035 FILES-036` |
| Each row's kind and read-only text | `FILES-004` |
| The place | `FILES-003` |
| The preview | `FILES-013` |
| A spec's heading and text | `FILES-014` |
| The editor and Save | `FILES-015 FILES-016` |
| The changed and gone notices | `FILES-017` |
| The not-kept notice | `FILES-022` |
| The space meter | `FILES-023` |
| Reset my files (menu, dialog) | `FILES-026` |
| The names-changed notice | `FILES-027` |
| The unreadable notice | `FILES-028` |
| New Folder, New File | `FILES-030` |
| Rename, the name field | `FILES-031 FILES-033` |
| Delete and its dialog | `FILES-032` |
| The site entry's read-only message | `FILES-034` |
| The phone's Actions menu | `FILES-037` |
| The code file's line on a phone | `FILES-012` |
| The Playground's Open, Save, Save As items and dialogs | `FILES-050`, `FILES-051`, `FILES-052` |
| The Playground's title | `FILES-051 FILES-053` |

## Announcements (FILES-036)

| When | Text |
|------|------|
| A folder opens | `[place], [n] items` |
| Create | `Made [name]` |
| Rename | `Renamed [old] to [new]` |
| Delete | `Deleted [name]` |
| Save | `Saved [name]` |
| Reset | `Your files were reset` |

Exact words are site text, checked by the site-text tests, and may be edited there as a small
adjustment ([the rules](../../../rules.md#design-gate)).
