# Data Model: Settings

What the feature holds, where it lives and how it changes. Names are the plan's, not the spec's.

## Settings (kept)

One record, key `cv-settings` in the browser's `localStorage`, written whole on every change.

| Field | Values | Default | Notes |
|-------|--------|---------|-------|
| `format` | `1` | `1` | A record with another format is ignored whole (FR-066) |
| `palette` | `graphite` \| `ocean` \| `ember` \| `forest` \| `violet` | `graphite` | FR-010 |
| `wallpaper` | `moving` \| `still` | `moving` | The visitor's own choice; kept even when motion is reduced or the browser can't draw it (FR-039, FR-040) |
| `motion` | `system` \| `reduce` | `system` | There is no "allow" (FR-050) |
| `transparency` | `system` \| `solid` | `system` | FR-051 |
| `text` | `default` \| `larger` \| `largest` | `default` | 100%, 115%, 130% (FR-052) |

**Validation**: each field is checked alone; an unknown or missing value takes its default and the
others are kept (FR-066). The same function runs in the inline script and in the bundle (R3).

**Defaults are not written**: a visitor who never changes anything has no key, and Reset settings
removes it.

## Page attributes (derived, never kept)

The five fields appear on `<html>` as `data-palette`, `data-wallpaper`, `data-motion`,
`data-transparency` and `data-text`, with the same values, set before the first paint (R3). Added
by the `os` script after first paint: `data-ready` (transitions may run, R5). Added by the wallpaper
starter: `data-wallpaper-live` on the host once the canvas has drawn (R9). Added by the phone
shell: `data-covered` on its root while a full-screen app is open (FR-041).

## Effective values (derived)

| Value | Rule |
|-------|------|
| Motion is reduced | the system's `prefers-reduced-motion: reduce` **or** `motion = reduce` (R8) |
| Transparency is solid | the system's `prefers-reduced-transparency: reduce` **or** `transparency = solid` |
| Wallpaper is moving | `wallpaper = moving` **and** motion is not reduced **and** the browser can draw it **and** forced colors are off |

## Preset (from the token export)

A theme of the group `palette`; not stored, not code. Its values are the tokens of its set
`palette-<name>` (the list is in [contracts/palettes.md](./contracts/palettes.md)): two glow
colours and the shared accents.

## Wallpaper state (in memory only)

| Field | Meaning |
|-------|---------|
| `p` | Ball A's offset from the screen's centre, in shorter-side units; ball B is `-p` by construction (FR-031) |
| `v` | Ball A's velocity, in shorter sides per second, never above `0.25` (FR-033) |
| `push` | The low-pass-filtered pointer force on each ball (the lag, FR-034) |
| `size` | The screen's width and height, so a resize rescales `p` (FR-037) |
| `colours` | The glows the shader draws: the root's computed `--token-color-wallpaper-glow` and `-second`, read each frame while a change runs (R5) |
| `state` | `off`, `loading`, `running`, `paused`, `unavailable` |

### State transitions

- `off` → `loading`: the shell is ready, the choice is `moving`, the browser has WebGPU, motion is
  not reduced.
- `loading` → `running`: the bundle is in, `init()` resolved and the first frame is drawn;
  `data-wallpaper-live` is set and the canvas fades in (R9).
- `running` ↔ `paused`: the tab is hidden, or a phone's full-screen app covers it (FR-041).
- `running`/`paused` → `off`: the switch goes off, or motion becomes reduced. The canvas fades out
  (or goes at once under reduced motion); everything is released.
- any → `unavailable`: `init()` rejects, the device is lost, or the bundle fails to load. The still
  wallpaper shows, and the switch says why (FR-040). A reload tries again.

## Reads for Data (not owned)

The visitor's files from the Files store (count and size, 010), the `cv-playground` key and
`cv-settings`, each as the length of what is kept (R14).
