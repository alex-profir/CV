# Contract: the presets

## The token export

A second theme group, `palette`, beside the existing `mode`. Each of its five themes enables the
sets `base` and `light` (as `mode/light` does today) and its own set, in this order in
`tokenSetOrder`: `base`, `light`, `palette-graphite`, `palette-ocean`, `palette-ember`,
`palette-forest`, `palette-violet`. `activeThemes` becomes `mode/light` and `palette/graphite`.

Each `palette-<name>` set defines **exactly** the same token names, no more (FR-011, the tokens
check's same-names rule), with values that are `{reference}`s to `color.base.*` where a base colour
exists and literal colours in the set where it doesn't:

| Token | What it is | Used by |
|-------|------------|---------|
| `color.wallpaper-glow` | the first ball and glow | wallpaper, still and moving |
| `color.wallpaper-glow-second` | the second ball and glow | wallpaper |
| `color.shell-accent` | the shell's accent | menus, dock marks, controls |
| `color.focus-shell` | the shell's focus indicator | every focus ring on the dark shell |
| `color.terminal-selection`, `color.terminal-selection-text` | the Terminal's selection | Terminal |
| `color.code.selection` | the code's selection | Playground, Files' editor |
| `color.playground.primary`, `color.playground.primary-text` | the Playground's primary button | Playground |

**Audit (T005)**: before the sets are written, every use of each of these, and of the tokens that
look alike (`color.focus`, `color.selection`, `color.selection-text`, `color.text.accent`,
`color.link-underline`, `color.pocket-key-accent`), is read; a token the CV page, `/cv` or print
uses stays out (FR-018), and this table is the audited list. A token missing here and used by the
dark shell as an accent is added with its set rows.

`palette-graphite` holds today's values byte for byte, so `tokens.generated.css`'s active output
doesn't change; a test compares it with `main`'s (the "nothing shifts" check).

The other four presets' values are chosen in the design gate and tuned until every pair below
passes. The names and moods are the spec's: Ocean (cyan, deep blue), Ember (orange, rose), Forest
(green, lime), Violet (purple, magenta). Each preset's two glows are a hue pair with the same
saturation and alpha range as Graphite's, so the balls read as the same object in a new colour.

The motion token source gains `motion.duration.theme = "600ms"` (FR-020, FR-021).

## The derived CSS (`packages/web/scripts/palette-css.ts`)

Written into the site's stylesheet from `tokens.generated.ts`, never by hand:

```css
@property --token-color-wallpaper-glow { syntax: '<color>'; inherits: true; initial-value: <Graphite's>; }
/* … one per swapped colour … */

:root[data-ready] {
  transition: --token-color-wallpaper-glow var(--token-motion-duration-theme) var(--token-motion-easing-standard),
              /* … one per swapped colour … */;
}
:root[data-motion="reduce"] { transition-duration: 0s; }  /* the twin of the media rule below */
@media (prefers-reduced-motion: reduce) { :root { transition-duration: 0s; } }

:root[data-palette="ocean"] { --token-color-wallpaper-glow: …; /* only what differs from Graphite */ }
/* … ember, forest, violet … */

:root[data-text="larger"]  { --token-typography-<each>-font-size: calc(<px> * 1.15); }
:root[data-text="largest"] { --token-typography-<each>-font-size: calc(<px> * 1.30); }
```

- `transition` is on `:root[data-ready]` only, so the stored choice, applied before first paint,
  never animates (FR-022, R5).
- The `@property` list and the `transition` list are the swapped tokens above and are generated
  together, so they can't disagree.
- The text rules cover every typography token that has a font size; `/cv` loads a stylesheet
  without them (FR-018).
- A fast test (`palettes.test.ts`) regenerates this CSS from `tokens.generated.ts` and fails if the
  committed stylesheet or the five combinations disagree with the token output.

## The contrast pairs (FR-013, FR-044, SC-003)

`palettes.test.ts` computes WCAG 2.2 contrast for every preset, using the preset's own resolved
values, for these pairs, each at the ratio shown. A pair's colours are read from the token output,
not written in the test.

| Pair | Ratio |
|------|-------|
| Shell text on the focused and unfocused window surfaces | 4.5:1 |
| Menu bar and dock text over the **brightest part of the wallpaper**: the glow's colour at its highest alpha composited over `color.wallpaper`, under the bar's and dock's own surface | 4.5:1 |
| The shell accent on the surface it sits on (marks, active controls) | 3:1 |
| The shell focus indicator on every surface it can sit on, and on the brightest wallpaper | 3:1 |
| The Playground's primary button text on its fill | 4.5:1 |
| The Terminal's selection text on its fill | 4.5:1 |
| Code text over the code selection | 4.5:1 |
| The selected preset's ring and check on the picker's surface | 3:1 |

A failing pair fails the build and names the preset, the pair and the ratio (FR-013). The list of
pairs is data in the test; a pair for a new accent is added with its token (the audit above).
