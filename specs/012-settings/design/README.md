# Design notes: Settings

The design is an interim local mockup (the constitution's interim provision, no Penpot until the
provision ends): static pages built from the real built site by [mockup/build.mjs](mockup/README.md),
with their PNG exports in [exports/](exports/), one per state, at 1× scale.
[wireframes.md](wireframes.md) holds the structure, the design values the spec leaves to the design
and the site text.

The shell around Settings is the site's own: the menu bar, the windows, the dock and the mobile
header are 005's Graphite look and the tokens in `packages/tokens`. Settings' window reuses Files'
dialog, notice and button forms, because Settings lends Files' confirmation dialog.

## Exports

Desktop, 1440 × 900:

| State | Export |
|-------|--------|
| D01 · Appearance, Graphite | `desktop-01-appearance-1440.png` |
| D02 · Ocean selected | `desktop-02-ocean-1440.png` |
| D03 · Ember selected | `desktop-03-ember-1440.png` |
| D04 · Forest selected | `desktop-04-forest-1440.png` |
| D05 · Violet selected | `desktop-05-violet-1440.png` |
| D06 · Moving wallpaper off by choice | `desktop-06-wallpaper-off-1440.png` |
| D07 · Moving wallpaper unavailable: motion reduced | `desktop-07-wallpaper-reduced-motion-1440.png` |
| D08 · Moving wallpaper unavailable: no graphics | `desktop-08-wallpaper-no-graphics-1440.png` |
| D09 · Accessibility | `desktop-09-accessibility-1440.png` |
| D10 · Motion reduced by the system | `desktop-10-motion-by-system-1440.png` |
| D11 · Always reduce, Solid, Larger chosen | `desktop-11-accessibility-chosen-1440.png` |
| D12 · Data | `desktop-12-data-1440.png` |
| D13 · Data, nothing saved | `desktop-13-data-empty-1440.png` |
| D14 · Reset my files | `desktop-14-reset-files-1440.png` |
| D15 · Reset settings | `desktop-15-reset-settings-1440.png` |
| D16 · Settings can't be kept | `desktop-16-not-kept-1440.png` |
| D17 · About | `desktop-17-about-1440.png` |
| D18 · Settings couldn't load | `desktop-18-load-failed-1440.png` |
| D19 · The site menu with "Settings…" | `desktop-19-site-menu-1440.png` |
| D20 · The five app icons at three sizes | `desktop-20-app-icons-1440.png` |
| D21 · The dock's liquid glass over the wallpaper | `desktop-21-dock-glass-1440.png` |
| D22 · The dock's liquid glass over a white window | `desktop-22-dock-glass-white-1440.png` |

Phone, 375 × 812 unless the name says otherwise:

| State | Export |
|-------|--------|
| P01 · The home screen | `phone-01-home-screen-375.png` |
| P02 · The list | `phone-02-list-375.png`, `-320.png` (320 × 568) |
| P03 · Appearance | `phone-03-appearance-375.png`, `-320.png` (320 × 568), `-landscape-812.png` (812 × 375) |
| P04 · Violet selected | `phone-04-violet-375.png` |
| P05 · Moving wallpaper unavailable | `phone-05-wallpaper-reduced-motion-375.png` |
| P06 · Accessibility | `phone-06-accessibility-375.png` |
| P07 · Motion reduced by the system | `phone-07-motion-by-system-375.png` |
| P08 · Data | `phone-08-data-375.png` |
| P09 · Reset settings | `phone-09-reset-settings-375.png` |
| P10 · Reset my files | `phone-10-reset-files-375.png` |
| P11 · Settings can't be kept | `phone-11-not-kept-375.png` |
| P12 · About | `phone-12-about-375.png` |
| P13 · Settings couldn't load | `phone-13-load-failed-375.png` |
| P14 · The title bar at 200% text zoom (assumed, unsigned) | `phone-14-title-bar-zoom-320.png` |

Every state shows the still wallpaper with its second glow at `82% 88%` (FR-032).

Rebuilt 2026-12-16 after the owner's review of PR #72 (review.md's addendum of that date), from the
site as built then and from the tokens: Data lists two rows, the visitor's files and the Playground's
code (D12 to D16, P08 to P11), and Forest's first glow is `#4ade805e` in every picker (D01 to D08,
D19, P03 to P05). The dock, the home screen and the site menu are the site's own now, Settings
included. No other board changed.

## The presets

Graphite is today's. The other four are proposed here for the owner to sign, and `review.md`
records them as signed. Each preset's two glows are a hue pair at the same alpha as Graphite's
(`61` and `33`; Forest's first is `5e`, a step dimmer, amended by the owner 2026-12-16), so the balls read as
the same object in a new colour. Tokens named as in
`contracts/palettes.md`.

| Preset | `wallpaper-glow` | `wallpaper-glow-second` | `shell-accent` and `focus-shell` | `terminal-selection` | `code.selection` | `playground.primary` |
|--------|------------------|-------------------------|-------------------------------|---------------------|------------------|----------------------|
| Graphite | `#818cf861` | `#2dd4bf33` | `#a5b4fc` | `#818cf8` | `#818cf840` | `#a5b4fc` |
| Ocean (cyan, deep blue) | `#22d3ee61` | `#3b82f633` | `#67e8f9` | `#22d3ee` | `#22d3ee40` | `#67e8f9` |
| Ember (orange, rose) | `#fb923c61` | `#fb718533` | `#fdba74` | `#fb923c` | `#fb923c40` | `#fdba74` |
| Forest (green, lime) | `#4ade805e` | `#a3e63533` | `#86efac` | `#4ade80` | `#4ade8040` | `#86efac` |
| Violet (purple, magenta) | `#c084fc61` | `#e879f933` | `#d8b4fe` | `#c084fc` | `#c084fc40` | `#d8b4fe` |

`terminal-selection-text` and `playground.primary-text` stay `#0c0d12` in every preset.

### Contrast, run by hand against the proposals

The pairs of `contracts/palettes.md`, computed with WCAG 2.2's formula from the token values, over
the wallpaper `#0c0d12`, the shell surface `#1b1c24` and the shell text `#ececf2`. "Brightest
wallpaper" is the glow at its full alpha over the wallpaper, without the bar's or the dock's own
surface, so it is the worst case.

| Pair (minimum) | Graphite | Ocean | Ember | Forest | Violet |
|----------------|----------|-------|-------|--------|--------|
| Shell text on the brightest first glow (4.5) | 8.7 | 6.8 | 7.7 | 6.6 | 8.2 |
| Shell text on the brightest second glow (4.5) | 11.3 | 13.1 | 12.4 | 10.6 | 12.1 |
| Accent on the shell surface (3) | 8.5 | 11.7 | 10.1 | 12.1 | 9.6 |
| Focus indicator on the shell surface (3) | 8.5 | 11.7 | 10.1 | 12.1 | 9.6 |
| Focus indicator on the brightest first glow (3) | 5.1 | 5.5 | 5.4 | 5.6 | 5.5 |
| Playground primary text on its fill (4.5) | 9.7 | 13.4 | 11.5 | 13.8 | 11.0 |
| Terminal selection text on its fill (4.5) | 6.5 | 10.7 | 8.6 | 11.1 | 7.3 |
| Code text on the code selection (4.5) | 9.6 | 8.3 | 8.9 | 8.1 | 9.3 |
| Selected preset's ring and check on the picker's surface (3) | 8.5 | 11.7 | 10.1 | 12.1 | 9.6 |

Every pair passes. `palettes.test.ts` recomputes them from `tokens.generated.ts`.

## Proposed tokens

The mockup's own values, to become design tokens when the feature is built (T013 to T019).

| Token | Value | Used by |
|-------|-------|---------|
| `size.settings-window-width` | 760px | the window |
| `size.settings-window-height` | 620px | the window |
| `size.settings-sidebar` | 200px | the sidebar |
| `size.settings-nav-row` | 36px | a sidebar button's height (wireframes, Layout, desktop) |
| `size.settings-thumb-width` | 160px | the picker's thumbnail (full column width on a phone) |
| `size.settings-thumb-height` | 100px | the picker's thumbnail |
| `size.settings-switch-width` | 40px (52px on a phone) | the switch's track |
| `size.settings-switch-height` | 22px (30px on a phone) | the switch's track |
| `size.settings-row-touch` | 48px | a phone's list rows, choices and buttons |
| `size.settings-dialog` | 400px | the dialog, `size.files-dialog` itself |
| `color.icon.settings-top` | `#a4a8b1` | the icon's tile, top |
| `color.icon.settings-bottom` | `#6f737d` | the icon's tile, bottom |
| `color.icon.settings-cog` | `#ffffff` | the cog, with a 2.2 px round join so its teeth are soft |

The dock's liquid glass (2026-12-16, `dock-glass/`, 005 FR-068 as amended, FR-083), built as
tokens: `color.dock-glass` (`color.base.glass-liquid`, `#1212184d`); `size.dock-blur` 2.5px;
`scale.dock-brightness` 0.56; `scale.dock-saturate` 1.9 (was 1.6); `radius.dock` 26px (was 22px);
the rim's stops `color.dock-rim` (`#ffffff57`), `-low` (`#ffffff14`), `-least` (`#ffffff08`),
`-mid` (`#ffffff12`) and `-back` (`#ffffff38`); the inner glow `color.dock-glow` (`#ffffff0d`) at
`size.dock-glow` 14px and `color.dock-glow-drop` (`#ffffff06`) at `size.dock-glow-drop` 8px and
`size.dock-glow-wide` 18px; `shadow.dock` 0 18px 44px; the lens `size.dock-lens` 56px (was 24px),
`size.dock-bevel` 26px and `scale.dock-fringe` 0.12; and `color.dock-glass-plain`
(`color.base.glass-deep`) where there are no backdrop filters. The sheen and its colour are gone.
Over a white window the names measure 4.66:1 as drawn in Chromium (dock.test.ts). D21 and D22 are
exported from the built site by `dock-glass/export.mjs`.

The icon is grey and white only: a white cog on a mid-grey tile, no hue, so it sits quietly beside the coloured icons.
The window's offset is the rule Files uses (right edge 40 px inside, top 64 px below the window in
front), so it adds no token.

## The prototype

The wallpaper's motion and the theme change are judged by watching them run, in
[prototype/README.md](prototype/README.md).
