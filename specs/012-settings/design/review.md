# Design Review: Settings

**Status**: Approved

<!--
  Status moves from Draft to Approved only when the project owner signs off the design
  (Constitution II). Until then, no code is written for this feature. T011 is the owner's: set
  Status to Approved, fill in the sign-off line and tick the boxes under "Owner checks".
-->

**Design**: an interim local mockup (the constitution's interim provision; no Penpot until the
provision ends), version of 2026-12-16 (the 2026-12-15 version rebuilt after the owner's review), built by [mockup/build.mjs](mockup/README.md) from the real
built site. Settings sits in 005's Graphite shell, beside the CV app, the Terminal, the Playground
and Files. Its own look is the shell's: dark surfaces, the site's three fonts, and a white cog
on a mid-grey tile.

## What is reviewed

| Artifact | File |
|----------|------|
| Wireframes: every desktop and mobile state, the design values the spec leaves to the design, accessibility and site text | [wireframes.md](wireframes.md) |
| Exports: desktop at 1440 × 900, 20 states | `exports/desktop-*-1440.png` |
| Exports: phone at 375 × 812 (13 states), 320 × 568 (the list and Appearance) and 812 × 375 in landscape (Appearance) | `exports/phone-*.png` |
| Notes, the five presets' colours with their contrast, proposed tokens | [README.md](README.md) |
| The running prototype of the two lights and the theme change | [prototype/README.md](prototype/README.md) |

## Design decisions

- **Name and icon**: **Settings**, after the CV app, the Terminal, the Playground and Files. Three
  a six-toothed white cog on a mid-grey tile with the shell's
  14 px corners; the only grey tile in the dock. The cog is drawn for this site and traces no system settings logo.
- **Window**: 760 × 620 px, opened 64 px below the window in front and 40 px inside the right edge.
- **Layout**: on desktop a 200 px sidebar of four sections and the chosen one beside it; on a phone a
  grouped list, each section full screen with a Back row.
- **The picker**: five thumbnails (the preset's wallpaper at its start positions, a small window in
  its accent and a dock pill); the selected one has a ring, a check and a bold name.
- **The switch and the reasons**: Moving wallpaper is a switch; when it can't be on it shows off,
  dimmed, with one line saying why (reduced motion, or this browser can't draw it).
- **Accessibility**: Motion, Transparency and Text size as segmented choices with the chosen one
  filled and ticked; Motion is one fixed "Reduced by your system" when the system asks.
- **Data**: a list of what the site keeps with its size, a line that none of it leaves the device,
  and the two resets, each in a dialog. The not-kept notice is in Data only.
- **The presets**: Graphite keeps today's colours. Ocean, Ember, Forest and Violet are proposed in
  [README.md](README.md#the-presets); every contrast pair of `contracts/palettes.md` passes for all five.
- **The still wallpaper**: its second glow moves from `88% 86%` to `82% 88%` so the two sit opposite
  each other (FR-032).
- **New tokens**: listed in [README.md](README.md#proposed-tokens).

## Original look

- [X] The icon, the glyphs and the layout are drawn for this site in its own tokens and fonts.
  Nothing comes from or traces an Apple, Microsoft or other product's settings app or icon.

## Owner checks

- [X] I watched the prototype: the lights' drift, the push and the bounce, the theme change over
  600 ms, reduced motion, the switch off, and the still wallpaper; and I am happy with the physics
  constants in `contracts/wallpaper.md` (or I changed them there).
- [X] I signed the five presets' colours in [README.md](README.md#the-presets).
- [X] I saw the wireframes and every export, and the words in the Site text table are the words.
- [X] T001's bundle question is decided: the ceiling is 60 KB gzipped (vgpu is 53.4 KB), by the owner on 2026-12-15.

## Sign-off

Mockup version of 2026-12-15 · Signed by: Alex Profir, project owner, who approved it in chat and told Claude to record it here · Date: 2026-12-15

## Addendum 2026-12-15: seamless reload

Data gains one row for the kept layout ("Open windows", saying "nothing saved" when empty), and the
wallpaper loses its fade. Approved ahead of being seen: the owner said to assume design changes
approved for an unattended run and reviews them afterwards.

- [ ] Owner: I saw D12's new row, "Open windows" with "{n} window" / "{n} windows" and "nothing
  saved" (wireframes.md D12, D13 and the Site text table), and the wallpaper with no fade. Added
  2026-12-15 by the unattended run, for the owner's signature.
  Superseded by the 2026-12-16 review below: the owner had the "Open windows" row removed, so
  there is nothing left of it to sign; the wallpaper's lack of a fade is in the 2026-12-16 line.

## Addendum 2026-12-16: the owner's review of PR #72

The owner reviewed the unattended run's decisions and asked for these design changes:

- **Forest dimmed**: "dim Forest's wallpaper glow until the labels and bar/dock text pass 4.5:1".
  Approved by the owner 2026-12-16. The owner has **not seen the exact value**: the first glow goes
  from `#4ade8061` to `#4ade805e` (38% to 37% alpha), the second stays `#a3e63533`, which takes the
  worst pair from 4.41:1 to 4.52:1.
- **Data**: the "Open windows" and "Settings" rows go (wireframes.md D12, D13).
- **Wallpaper**: still and moving are one drawing, so switching looks the same; in a WebGPU browser
  the still wallpaper now looks as the moving one does (no CSS dithering).
- **Kept as they are**: the halt's speed, the selection colours, the size limits.

Mockup version of 2026-12-16: `mockup/build.mjs` reads the presets from the tokens and Data's list
has the two rows, so the boards show what the site shows. Every board was rebuilt from the site
as built on 2026-12-16; the only changes are Forest's first glow (`#4ade805e`, 37% alpha; in every
picker, too small a step to see beside the old 38%) and Data's two rows (D12 to D16, P08 to P11).
The wireframes now say that a reload starts from the kept place, that the still wallpaper is the
moving one's drawing held still where it can be drawn (FR-032, FR-045, FR-046 as amended), and
the text-size layout rules of T131 (FR-073 as amended).

- [X] Owner: I saw the 2026-12-16 boards (Forest at `#4ade805e`, Data's two rows), the wireframes'
  still-wallpaper and text-size rows, and the wallpaper with no fade, and I approve this addendum.
  Approved by the owner in chat on 2026-12-17 and recorded here by Claude.

## Addendum 2026-12-16: the dock's liquid glass

The mockup in `dock-glass/`. The owner saw it in the built-in browser on the built desktop and said it
"looks and feels right", asking that the borders blend more; the softened rim is in `glass.css`.
Recorded here by Claude from the owner's message.

Built 2026-12-16 (T138 to T141): the values are tokens (`README.md`, Proposed tokens), the row is in
`wireframes.md`, and the built dock is exported as D21 (over the wallpaper) and D22 (over the CV's
white page). Decided in the unattended run: the browser bends content where it is Chromium (Firefox
and Safari parse an SVG backdrop filter and draw nothing, and `CSS.supports` can't tell); elsewhere
the wallpaper's drawing bends only the glows, not the dots or the base gradient, which the dock's blur
hides; the old sheen is gone, as the mockup hides it.

- [X] Owner: I saw D21 and D22 and they match the mockup I approved.
  Approved by the owner in chat on 2026-12-17 and recorded here by Claude, as built: the small yellow-brown mark above the
  Terminal's icon on D22 was pointed out and accepted.

## Addendum 2026-12-16: the phone title bar at 200% zoom (T137)

At 200% browser text zoom on a 320 px phone, the full-screen title bar's Home button, app name and
Specs button overlap. **First layout** (assumed; replaced below): when the three
don't fit on one line, the app name takes its own second row and Home and Specs stay on the first.
Where they fit, the header is unchanged. **Built differently (2026-12-16)**: the name below both
buttons puts Specs before the name on screen but after it in the page, and 004 FR-027 forbids CSS
that reorders boxes (layout.test.ts), so when the three don't fit each takes a row in their order:
Home, the name centred, then Specs. Wireframe: `wireframes.md` P14 and its row; board:
`exports/phone-14-title-bar-zoom-320.png`.

- [X] Owner: I saw the phone title bar with Home, the app name and Specs on a row each and I approve it.
  Approved by the owner in chat on 2026-12-17 and recorded here by Claude.
