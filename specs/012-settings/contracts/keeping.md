# Contract: keeping and applying the settings

## The key

`localStorage['cv-settings']`, a JSON object (the shape is in [data-model.md](../data-model.md)):

```json
{ "format": 1, "palette": "ocean", "wallpaper": "still", "motion": "reduce", "transparency": "solid", "text": "larger" }
```

- Written whole after each change, through `store.set(patch)`; if the write throws, the previous
  value is put back, the settings stay in memory for the visit, and the not-kept notice is set
  (FR-063). The notice is shown only when storage is off, full or refuses a write, and only in
  Settings.
- Fields equal to their default are still written once any field changes; a visitor who has never
  changed anything has no key. Reset settings removes the key.
- **Reading** (`parseSettings(raw: string | null): Settings`, `src/settings/core.ts`): returns the
  defaults for `null`, unparseable text, a non-object, or a `format` other than `1`; otherwise each
  field alone: a value outside its list becomes that field's default (FR-066). It never throws.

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
above 0.6 KB. It is on `/` only: `/cv`, `/404` and the other pages don't carry it (FR-018).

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
  and applies it as a change made here, within 2 s (FR-064). Last write wins.
- The store lives in the Settings bundle; the `os` script holds no store. A tab where Settings
  was never opened still follows another tab's change, because the starter (R1) and the CSS read
  the attributes, and a small `storage` listener in the starter applies them: it runs the same
  `parseSettings` on the event's value (the function is shared with the inline script, so it is
  already in the page; the listener adds about 80 bytes).

## What never happens

No request carries a setting; there is no cookie; no setting is sent in a URL; the values never
appear in the Vercel Web Analytics events (FR-065, SC-010). A test records every request of a
session in which every setting was changed and checks none of the five values appears in a URL,
header or body.
