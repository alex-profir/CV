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
  `data-wallpaper-live` is set and the canvas replaces the glows in one frame (FR-046; amended
  2026-12-15, it said "and the canvas fades in (R9)").
- `running` ↔ `paused`: the tab is hidden, or a phone's full-screen app covers it (FR-041).
- `running`/`paused` → `off`: the switch goes off (after the halt), or motion becomes reduced. The
  glows replace the canvas in one frame; everything is released (FR-046; amended 2026-12-15, it said
  "The canvas fades out (or goes at once under reduced motion)").
- any → `unavailable`: `init()` rejects, the device is lost, or the bundle fails to load. The still
  wallpaper shows, and the switch says why (FR-040). A reload tries again.

## Session (kept; added 2026-12-15)

One record, key `cv-session` in `localStorage`, apart from the settings, written whole when the page
is hidden or left and when the balls stop (FR-078). The shape and its reading are in
[contracts/keeping.md](./contracts/keeping.md#the-session-the-layout-and-the-balls-fr-045-fr-075-to-fr-079-added-2026-12-15).

| Field | Values | Notes |
|-------|--------|-------|
| `format` | `1` | Another format is ignored whole |
| `balls` | `{ x, y, vx, vy, t }` or absent | Ball a's place as fractions, velocity in shorter sides per second, the drift's clock (FR-045) |
| `layout.shell` | `desktop` \| `mobile` | The shell it was kept in; the other shell follows `shellChanged` (FR-076) |
| `layout.windows` | front first: `{ id, geometry, minimized, maximized, specs }` | `maximized`: the box it goes back to, or `null` (FR-075) |
| `layout.focused` | a window id or `null` | Must be a shown window, or nothing is focused |
| `layout.open` | a view or `null` | A phone's open app |

**Restored** by the reducer's `restore` (os-core): unknown views and ids dropped, fitted to the area,
no animation, no effects (FR-076). **Listed** in Data as the open windows (FR-079), read from the
shell's state, which is what the next write keeps.

Page attribute: `data-restoring` on `<html>`, set by the inline script when a layout is kept, removed
by the `os` script once the layout is applied (FR-077).

## Reads for Data (not owned)

The visitor's files from the Files store (count and size, 010), the `cv-playground` key and
`cv-settings`, each as the length of what is kept (R14).
