# Contract: The Playground's Interface

The structure, names, focus and announcements of the Playground, as the approved design
(design/playground/wireframes.md) sets them and the tests read them. Class names are the ones the mockup's
`playground.css` uses, without its `pg-` prefix. Every element listed carries its `data-req`
values literally in TSX (PLAY-074).

## Desktop: the window's content

```text
section.playground                                   aria-label "Playground"
├── div.playground-loading            (download states only)
│   ├── h2                              "Downloading TypeScript" | "TypeScript needs one download" | "The download stopped" | "TypeScript won't open"
│   ├── progress.playground-progress    aria-label "TypeScript download", aria-valuetext "2.4 MB of 6.3 MB"
│   ├── p                               sizes and the explanation
│   └── button.playground-retry         (offline only)
├── div.playground-toolbar              role="toolbar", aria-label "Playground tools"
│   ├── button.run                      "Run", aria-keyshortcuts "Meta+Enter" | "Control+Enter"
│   ├── button.stop                     "Stop", aria-disabled with no run
│   ├── button.examples                 aria-expanded, aria-controls the panel
│   ├── button.options                  aria-pressed
│   ├── button.share
│   └── p.run-state                     "Running · 1 timer left · 2.4 s" | "Finished in 5.01 s" | …
├── div.playground-message              role="status" (each new message announced politely)
│   ├── p                               the message
│   ├── button | input[readonly]        its action, or the link field (PLAY-052)
│   └── button.dismiss                  "Dismiss"
├── div.playground-body
│   ├── div.playground-editor           data-focus-home: Monaco's editor (contracts/engine.md)
│   └── div.playground-side
│       ├── div.pane-tabs               role="tablist", aria-label "Panes"
│       │   └── button[role=tab] × 4    "JavaScript", "Declarations", "Errors 1", "Logs 4"
│       ├── div.pane[role=tabpanel]     one shown: .pane-javascript | .pane-declarations | .pane-errors | .pane-logs
│       ├── section.options-panel       (when open, in place of the panes) aria-labelledby its heading
│       └── section.examples-panel      (when open, under its button) aria-labelledby its heading
├── div.playground-status               "Ln 3, Col 6", "Spaces: 2", "✓ No errors" | "⊗ 1 error" | "Checking…", "Tab moves focus", span.ts-version "TypeScript 5.9.3"
└── div.playground-scrim + section.playground-popup   role="alertdialog" (stuck) | "dialog" (reset, keys), aria-modal="false"
```

The runner's frame is not in this tree. `iframe.playground-runner` (hidden, one per run,
contracts/runner.md) lives in a hidden host appended once to `document.body`, never inside
`section.playground` and never moved: removing or moving a frame ends its worker, and the content
unmounts for Show specs and shell switches, which must not end a run (PLAY-005, PLAY-061). Stop, a new
run, the window's close and `pagehide` remove it.

- **Errors pane**: `ol` of `li > button.error` ("⊗ 14:7 Type 'string' is not assignable … TS2322"),
  each moving the editor's cursor to its place and focusing the editor; or `p` "✓ No errors. The
  code checks with the current options."
- **Logs pane**: `p.logs-dropped` when entries were dropped; `ol.logs` of `li.log[data-level]`, each
  with `span.level` (the word and its glyph), the values as text, and for errors
  `button.log-line` "line 12". Text only: no value is ever rendered as markup (PLAY-047).
- **Options panel**: groups as fieldsets with legends (Language, Strict checks, Other checks,
  Output); `select` for `target`, a checkbox per flag with its name in `code` and its description
  as the control's description; `button.options-defaults` "Reset to defaults"; `p` naming the
  options changed from the defaults.
- **Examples panel**: a `ul` per group under its heading, each example a `button` with title and
  description, the current one `aria-current="true"`; the note "An example replaces your code. Undo
  brings it back."
  An example sets any option it needs (PLAY-027) and leaves the visitor's others as they are, none of the
  examples setting one today. PLAY-030's defaults are what the examples are checked against, not what
  choosing one imposes. The message's Undo, for an example, Reset or a shared link, brings the options
  back with the code; the editor's own undo takes back the code alone, since options aren't in its
  history, and takes Undo off the message.
- **Popups** cover the Playground's window only (`.playground-scrim` is inside
  `section.playground`), never the shell or another window (PLAY-050).

## Mobile: the full-screen view's content

```text
section.playground-mobile             aria-labelledby its h2
├── svg (the app's icon)
├── h2                                  "The Playground is best on a desktop" | "This link holds TypeScript code"
├── p
├── button.share-link                   "Share link" (navigator.share, else copies and says so)
├── button.copy-link                    "Copy link"
└── p.playground-mobile-note            role="status": "The link opens the Playground on a desktop." → "Link copied."
```

## Focus

| When | Focus goes to |
|------|---------------|
| Opened, downloading or offline | The window's title (SHELL-040, SHELL-004) |
| Ready, if focus is still in the window | The editor (`[data-focus-home]`), and the editor's name and description are announced (PLAY-004) |
| A message with an action appears | Stays where it is; the message is announced |
| Examples or Options opened | The panel's first control; Escape closes and returns to its button |
| Stuck popup, appearing while focus is in the window | `Stop` (PLAY-051); Escape keeps waiting and returns focus where it was |
| Stuck popup, appearing while focus is elsewhere | Stays where it is (PLAY-050) |
| Reset… or Keys… | `Reset` or the Keys popup's close; Escape cancels and returns to the menu bar's title (the shell's menu rule) |
| The stuck popup in place of Keys or Reset | The stuck popup closes the other and takes focus to Stop; leaving it, focus goes where the closed popup would have sent it (PLAY-051) |
| An error in the Errors pane, or a log's line | The editor, at that place |
| Shared link opened | The editor, once ready (PLAY-053) |

Tab order: the toolbar, the message, the editor, the pane tabs, the open pane, the status bar.
`Ctrl+M` (`Ctrl+Shift+M` on a Mac) toggles Tab moving focus out of the editor (PLAY-062).

## Announcements

Through the shell's announcer, polite, never moving focus (research R23): the download's
start, each 25% and its end or failure (PLAY-065); the error count after a pause in typing (PLAY-064);
"3 new log entries", at most once a second (PLAY-064); a run's start, its timer count when it changes
(at most once a second), its end (PLAY-066); every message; "The code is running again." when the
popup closes by itself (PLAY-049).

## `data-req` targets

| Element | Requirements |
|---------|--------------|
| The dock item's and home icon's `PlaygroundIcon` (through the shell's item) | PLAY-001 |
| `section.playground` | PLAY-003 PLAY-068 PLAY-071 PLAY-072 PLAY-074 |
| `div.playground-loading`, `progress.playground-progress` | PLAY-007 PLAY-065 PLAY-069 |
| `div.playground-loading` (offline), `button.playground-retry` | PLAY-011 |
| `button.run` | PLAY-032 PLAY-033 PLAY-083 |
| `button.stop` | PLAY-038 |
| `p.run-state` | PLAY-036 PLAY-066 |
| `div.playground-message` | PLAY-014 PLAY-019 PLAY-052 PLAY-053 PLAY-055 PLAY-056 PLAY-057 |
| `div.playground-editor` | PLAY-015 PLAY-016 PLAY-017 PLAY-018 PLAY-062 PLAY-063 PLAY-081 PLAY-082 PLAY-083 PLAY-084 |
| `div.pane-tabs` | PLAY-020 PLAY-064 |
| `.pane-javascript`, `.pane-declarations` | PLAY-021 PLAY-023 |
| `.pane-errors` | PLAY-016 PLAY-022 |
| `.pane-logs` | PLAY-034 PLAY-035 PLAY-043 PLAY-044 PLAY-047 |
| `section.options-panel` | PLAY-024 PLAY-025 PLAY-026 |
| `button.examples`, `section.examples-panel` | PLAY-027 PLAY-028 PLAY-031 |
| `button.share` | PLAY-052 PLAY-055 |
| `section.playground-popup` (stuck) | PLAY-048 PLAY-049 PLAY-050 PLAY-051 |
| `section.playground-popup` (reset) | PLAY-080 |
| `section.playground-popup` (keys) | PLAY-083 PLAY-085 |
| `span.ts-version` | PLAY-012 |
| `div.playground-status` | PLAY-016 PLAY-062 |
| `section.playground-mobile`, `button.share-link`, `button.copy-link` | PLAY-058 PLAY-059 PLAY-060 |
| The Playground's menu items (`menuItems`) | PLAY-003 PLAY-085 (Reset…: PLAY-080) |
