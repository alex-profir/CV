# Contract: the Files app

## Declaration (`src/apps/files/app.tsx`, in the `os` script)

```ts
export const filesApp: App = {
  id: 'files',
  name: siteText.os.views.files,          // "Files"
  shells: ['desktop', 'mobile'],
  needsNetwork: false,
  Icon: FilesIcon,                         // the design's folder on a mint-to-teal tile
  Content: FilesLoader,                    // imports the bundle on first render (research R1)
  focusOnOpen: '.files [data-focus-home]', // the list
  menuItems: [/* New Folder, New File, Rename (F2), Delete (Delete), Up, Home, Reset my files… */],
  onClose: closeFiles,                     // asks first with unsaved text (FR-016)
};
```

`APPS` becomes `[cvApp, terminalApp, playgroundApp, filesApp]`, the design's order (FR-001). os-core's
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
  tmpBytes(): number;                           // the Terminal session's /tmp, for the space (FR-023)
  mac: boolean;
};
```

- The loader imports the address in `#os`'s `data-files`, adds the `<link>` named in
  `data-files-style` and waits for it, calls `mount` once per page and renders `Files`.
- The bundle fetches the specs' text itself, once, from `#os`'s `data-spec-text` (moved out of the
  host to save `os` bytes for the Playground's files, 012 T070).
- The bundle's `react` and `react/jsx-runtime` resolve to `src/apps/files/host-react.ts`, whose
  exports are live bindings filled by `mount` before the first render. The build fails if the bundle
  holds React's own code (it would carry `react.transitional.element`'s symbol text).
- A failed import (first visit, the network gone) shows one line in D15's notice form, "Files couldn't
  load.", with Try again; the rest of the shell is untouched.

The picker bundle (`assets/picker-<hash>.js`, `data-picker`) has the same `mount` and host, and
returns `{ Open, SaveAs }` dialogs for the Playground (research R2).

## Opening (FR-010 to FR-014)

`kinds.ts` gives an entry's kind and `OpenTarget` (data-model.md). Files opens:

| Entry | Desktop | Phone |
|-------|---------|-------|
| Folder | Files at it | Files at it |
| `cv` | The CV app at its section or entry, heading focused and announced; `cv.json` at the start | Same, full screen |
| `spec` | The preview: heading as `cat` shows it, then the full text, read only | Same |
| `code` | The Playground, holding the file (FR-051) | The preview, read only, with D-P08's line |
| `text`, site's | The preview, read only | Same |
| `text`, visitor's | The preview, in the editor | Same |

## Keys

Research R13. Every key works only with focus in the element it acts on; the menu shows F2, Delete
and the Up key.

## `data-req` targets

| Element | `data-req` |
|---------|------------|
| Files' root in the window or full-screen view | `012-files-app-FR-001 012-files-app-FR-003` |
| The list | `012-files-app-FR-002 012-files-app-FR-035 012-files-app-FR-036` |
| Each row's kind and read-only text | `012-files-app-FR-004` |
| The place | `012-files-app-FR-003` |
| The preview | `012-files-app-FR-013` |
| A spec's heading and text | `012-files-app-FR-014` |
| The editor and Save | `012-files-app-FR-015 012-files-app-FR-016` |
| The changed and gone notices | `012-files-app-FR-017` |
| The not-kept notice | `012-files-app-FR-022` |
| The space meter | `012-files-app-FR-023` |
| Reset my files (menu, dialog) | `012-files-app-FR-026` |
| The names-changed notice | `012-files-app-FR-027` |
| The unreadable notice | `012-files-app-FR-028` |
| New Folder, New File | `012-files-app-FR-030` |
| Rename, the name field | `012-files-app-FR-031 012-files-app-FR-033` |
| Delete and its dialog | `012-files-app-FR-032` |
| The site entry's read-only message | `012-files-app-FR-034` |
| The phone's Actions menu | `012-files-app-FR-037` |
| The code file's line on a phone | `012-files-app-FR-012` |
| The Playground's Open, Save, Save As items and dialogs | `012-files-app-FR-050`, `-FR-051`, `-FR-052` |
| The Playground's title | `012-files-app-FR-051 012-files-app-FR-053` |

## Announcements (FR-036)

| When | Text |
|------|------|
| A folder opens | `[place], [n] items` |
| Create | `Made [name]` |
| Rename | `Renamed [old] to [new]` |
| Delete | `Deleted [name]` |
| Save | `Saved [name]` |
| Reset | `Your files were reset` |

Exact words are site text, checked by the site-text tests, and may be edited there without a design
change (a wording adjustment, Constitution II).
