# Contract: keeping and applying the settings

## The key

`localStorage['cv-settings']`, a JSON object (the shape is in [data-model.md](../data-model.md)):

```json
{ "format": 1, "palette": "ocean", "wallpaper": "still", "motion": "reduce", "transparency": "solid", "text": "larger" }
```

- Written whole after each change, through `store.set(patch)`; if the write throws, the previous
  value is put back, the settings stay in memory for the visit, and the not-kept notice is set
  (SETTINGS-063). The notice is shown only when storage is off, full or refuses a write, and only in
  Settings.
- Fields equal to their default are still written once any field changes; a visitor who has never
  changed anything has no key. Reset settings removes the key.
- **Reading** (`parseSettings(raw: string | null): Settings`, `src/settings/core.ts`): returns the
  defaults for `null`, unparseable text, a non-object, or a `format` other than `1`; otherwise each
  field alone: a value outside its list becomes that field's default (SETTINGS-066). It never throws.

## The attributes (the page's interface, R3)

On `document.documentElement`:

| Attribute | Values | Set by |
|-----------|--------|--------|
| `data-palette` | `graphite`, `ocean`, `ember`, `forest`, `violet` | the inline script; then the store |
| `data-wallpaper` | `moving`, `still` | the same |
| `data-motion` | `system`, `reduce` | the same |
| `data-transparency` | `system`, `solid` | the same |
| `data-text` | `default`, `larger`, `largest` | the same |
| `data-ready` | present | the `os` script's first effect, after first paint |

All five are always present, so a style sheet never has to test for their absence.

## The inline script (`src/settings/boot.ts`, built into the root page's `<head>`)

Runs before first paint, beside the existing `data-shell` script (`ShellPage.tsx`):

1. `const s = parseSettings(localStorage.getItem('cv-settings'))`, inside `try`, so a throwing
   storage gives the defaults.
2. Sets the five attributes from `s`.

It imports nothing; the build bundles `core.ts` and `boot.ts` into one IIFE string, so the rules
exist once. Its size is part of the root page, not the `os` script, and a build check fails it
above 0.6 KB. It is on `/` only: `/cv`, `/404` and the other pages don't carry it (SETTINGS-018).

## The store (`src/apps/settings/store.ts`, in the Settings bundle)

```ts
type Store = {
  get(): Settings;
  set(patch: Partial<Settings>): void;     // keeps, sets the attributes, announces nothing
  reset(): void;                           // removes the key, sets the defaults' attributes
  subscribe(listener: (s: Settings) => void): () => void;
  kept(): boolean;                         // false once a write has been refused
};
```

- `set` and `reset` update the attributes **after** the write attempt, so the page matches what a
  reload would show; a refused write still changes the attributes for the visit.
- A change is applied by writing `data-palette` and the others; the CSS does the rest (R4, R5).
- **Tabs**: `store` listens to `window`'s `storage` event for `cv-settings`, parses the new value
  and applies it as a change made here, within 2 s (SETTINGS-064). Last write wins.
- The store lives in the Settings bundle; the `os` script holds no store. A tab where Settings
  was never opened still follows another tab's change, because the starter (R1) and the CSS read
  the attributes, and a small `storage` listener in the starter applies them: it runs the same
  `parseSettings` on the event's value (the function is shared with the inline script, so it is
  already in the page; the listener adds about 80 bytes).

## What never happens

No request carries a setting; there is no cookie; no setting is sent in a URL; the values never
appear in the Vercel Web Analytics events (SETTINGS-065). A test records every request of a
session in which every setting was changed and checks none of the five values appears in a URL,
header or body.

## The session: the layout and the balls (SETTINGS-045, SETTINGS-075 to SETTINGS-079; added 2026-12-15)

`localStorage['cv-session']`, a JSON object apart from `cv-settings`, so Reset settings never
touches it and it has no reset of its own (SETTINGS-079):

```json
{
  "format": 1,
  "balls": { "x": 0.25, "y": 0.375, "vx": 0.012, "vy": -0.02, "t": 132.5 },
  "layout": {
    "shell": "desktop",
    "windows": [
      { "id": "terminal", "geometry": { "x": 120, "y": 40, "width": 720, "height": 460 }, "minimized": false, "maximized": null, "specs": false },
      { "id": "cv", "geometry": { "x": 200, "y": 24, "width": 880, "height": 700 }, "minimized": false, "maximized": null, "specs": true }
    ],
    "focused": "terminal",
    "open": null
  }
}
```

- `balls`: ball a's place as fractions of the screen (`0` to `1`), its velocity in shorter sides
  per second (each axis at most `0.25`, SETTINGS-033's ceiling) and the drift's clock in seconds. Ball b is
  its mirror. Absent before the balls have a place of their own.
- `layout`: the shell it was kept in; the windows front first, each with its id (`cv`, or a view and
  a document, `playground:~%2Ffizzbuzz.ts`), its box in CSS pixels of the desktop area, whether it is
  minimized, the box a maximized window goes back to (or `null`) and whether it shows its specs; the
  focused window; and on a phone the open app (or `null`). App contents are not kept (SETTINGS-075).
- **Written** whole, inside `try`, on `pagehide` and on `visibilitychange` to hidden, and when the
  balls stop, never on each frame. One function writes it: it asks the shell for the layout and the
  wallpaper for the balls, so neither part overwrites the other with an old value. With two tabs,
  the last write wins (SETTINGS-078). A refused write is ignored: the visit goes on.
- **Reading** (`readSession(raw: string | null): Session`, `src/settings/session.ts`): `null`,
  unparseable text, a non-object or a `format` other than `1` give `{ balls: null, layout: null }`;
  otherwise each part alone. Balls with a place outside `0` to `1`, a velocity over the ceiling or a
  clock that isn't a finite number from `0` give `null`. A layout whose shell, window list, focus or
  open app has the wrong type gives `null`; a window with a damaged id or box is dropped. It never
  throws (SETTINGS-078).
- **The inline script** reads the record too: with balls kept it sets `--wallpaper-glow-x` and `-y`
  on the root before the first paint (SETTINGS-045); with a layout kept it sets `data-restoring` on the
  root, which holds back the pre-rendered CV window and the home screen's icons until the shell has
  restored the layout, and which CSS alone lifts after `motion.duration.reveal` (3 s, a token added
  for it) if the shell's script never runs (SETTINGS-077). The `os` script removes it once it has decided, whether it
  restored anything or not.
- **Restoring** is the reducer's `restore` action, dispatched with `hydrated`, before the first
  paint after hydration, with no animation and no focus move or announcement (SETTINGS-076). Unknown views
  and ids, a document window of an app that has none, and repeated ids are dropped; windows are fitted
  to the area; a layout of the other shell follows `shellChanged`. A link to an app is applied after
  it, so its window is in front. A document window opens whatever its file: the os script can't see
  the site's files before Files' bundle, so Files' handling of a deleted file applies (FILES-054).
