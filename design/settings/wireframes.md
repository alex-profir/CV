# Wireframes: Settings

These wireframes show structure, order and behavior only. The local mockup sets
the visual design, and its exports are in [exports/](exports). The
frames aren't to scale. Desktop frames stand for a 1440 × 900 browser window, phone frames for
375 × 812 unless a frame says otherwise.

Text in `[brackets]` comes from the site (the build, the Files store's count). Everything else is
site text, set by this design. The full list is under [Site text](#site-text).

## Legend

The shell's, the Terminal's, the Playground's and Files' legends hold. These marks are new:

| Mark | Meaning |
|------|---------|
| `░░░░░` | The current section in the sidebar: a faint tint of the accent and a 2 px accent edge |
| `( ◉ Graphite )` | A preset: a thumbnail above its name. `◉` marks the selected one: a 2 px accent ring, a check badge on the thumbnail and a bold name, never the colour alone |
| `[ ●━ ]` / `[ ━○ ]` | The switch, on and off. Dimmed with `aria-disabled` when it can't be on |
| `ⓘ` | A reason, one line under the control it explains |
| `[✓ Default │ Larger ]` | A choice of two or three: the chosen one is filled, ticked and bold |
| `🔒 Reduced by your system` | A fixed value the visitor can't change: a lock glyph and the words |
| `:::::` | The scrim inside Settings' window behind a dialog. It never covers the shell |

## Design values the spec leaves to the design

| Value | Set to | Spec |
|-------|--------|------|
| Name and icon | **Settings**. An original glyph: a plain six-toothed white cog with soft teeth on a mid-grey tile with the shell's 14 px corners. It is the only grey tile among the dock's icons, and is drawn for this site, tracing no system settings logo | SETTINGS-001 |
| Place in the dock and on the home screen | After the CV app, the Terminal, the Playground and Files. On the phone's four-column home grid it begins the second row | SETTINGS-001, SHELL-003 |
| Window when opened | 760 × 620 px. Its right edge 40 px inside the desktop area's right edge, its top 64 px below the top of the window in front, so that window's title bar and app bar stay visible. Fitted to the area as Files is, and its content scrolls when the area is shorter. With no window open, centered. At 1440 × 900 with the CV window open: x 640, y 88 in the area | SETTINGS-001, SHELL-018 |
| Layout, desktop | A 200 px sidebar of four buttons (a glyph and a name, 36 px high, the current one tinted with an accent edge), and the chosen section's content in a 24 px padded panel beside it that scrolls on its own | SETTINGS-003 |
| Layout, phone | The first screen is the grouped list: one rounded group of four 48 px rows, each with a glyph, the name and a chevron. A section opens full screen under the shell's header, with a 48 px "‹ Settings" Back row above its content | SETTINGS-003 |
| The dock's liquid glass | As `dock-glass/` (approved 2026-12-16): a `#1212184d` tint over what is behind, blurred 2.5 px, dimmed to 0.56 and saturated 1.9; 26 px corners; a faint inner glow (14 px at `#ffffff0d`, and 18 px 8 px down at `#ffffff06`) and the shadow 0 18 px 44 px; a 1 px rim at 168° fading `#ffffff57` → `#ffffff14` 26% → `#ffffff08` 62% → `#ffffff12` 80% → `#ffffff38`, no sheen. The lens bends what is behind toward the edges by a rounded-rectangle bevel 26 px deep at the dock's own size, pushing up to 56 px, red 12% further and blue 12% less (the fringe). Where the browser can't bend content, the wallpaper's own drawing bends the wallpaper under it, never over a window; elsewhere the glass is the same without the bend. Reduced transparency or Solid: the solid dock as before. Exports D21 (over the wallpaper) and D22 (over the CV's white page) | SHELL-068, SETTINGS-083 |
| Phone title bar at 200% zoom | The shell's full-screen title bar keeps Home at the left, the app's name centred and Specs at the right. When the three can't share one line without the name leaving its centre or touching either button (at 200% browser text zoom on a 320 px phone, say), each takes a row of its own in their order: Home at the start, the name centred, Specs at the end, so what is read is what is seen (PAGE-027 forbids reordering boxes, which rules out the name below both buttons); where they fit, the bar is as before. Home and Specs keep their 44 px targets. Assumed 2026-12-16, unsigned (review.md) | SETTINGS-073, SHELL-034 |
| The picker | A `radiogroup` named Theme: five presets in a grid of three columns on desktop (160 × 100 px thumbnails, 16 px gaps, two rows), two columns on a phone (full column width, 100 px high). A thumbnail is the preset's wallpaper (its two glows at their start positions, `18% 12%` and `82% 88%`) with a small window in its accent and a dock pill, and never moves. Below it the preset's name | SETTINGS-014 |
| The selected preset | A 2 px ring in the shell accent, offset 2 px, a 20 px check badge in the corner and a bold name. The ring and badge pass 3:1 on the picker's surface in every preset | SETTINGS-014, SETTINGS-013 |
| The switch | Moving wallpaper: a 40 × 22 px track (52 × 30 px on a phone) with a round knob. On it is filled with the accent and the knob is dark; off it is the raised surface and a light knob. Unavailable it is dimmed to 55% and the reason is one line with an ⓘ under its row | SETTINGS-030, SETTINGS-039, SETTINGS-040 |
| The choices | Motion, Transparency and Text size are segmented groups of two or three, 32 px high (48 px on a phone), the chosen one filled, ticked and bold. When the system asks for reduced motion, Motion is one fixed value with a lock and the words "Reduced by your system" | SETTINGS-050 to SETTINGS-052 |
| Data | A bordered list of two rows (what, then its count and size in the chip font), a line that none of it leaves the device, a hairline, then each reset as a row: its name, one line of what it does and its outlined button | SETTINGS-060 to SETTINGS-062 |
| Dialogs | Files' confirmation dialog, lent: inside Settings' window only, the window's content dims behind it and the shell doesn't, 400 px wide, a heading, one paragraph, two buttons, the safe one focused. On a phone the buttons stack at 48 px | SETTINGS-061, SETTINGS-062 |
| The not-kept notice | Files' notice form: one line at the top of Settings' window, a warning triangle, an amber edge and a dismiss control. It shows in Data only (contract) | SETTINGS-063 |
| The loader's failure | Files' failure form: one rose-edged line "Settings couldn't load." with Try again | contract |
| The menu bar's item | "Settings…" in the site menu, directly under "About this site" | SETTINGS-002 |
| The preset colours | Graphite keeps today's. The other four are signed in `review.md`; the table is in [README.md](README.md#the-presets) with the contrast pairs run by hand | SETTINGS-011, SETTINGS-013 |
| The still wallpaper | The two glows sit opposite each other about the centre: the first stays at `18% 12%`, the second moves from `88% 86%` to `82% 88%` (a shift of 6 and 2 percent of the screen). Every export shows the new position. After the balls have stopped (the switch turned off, or motion reduced), the glows sit where the balls stopped, the second at the first's mirror, for the rest of the visit; a reload starts from the kept place (SETTINGS-045), or from `18% 12%` and `82% 88%` when none is kept. Where the browser can draw the moving wallpaper and forced colors are off, the still wallpaper is the moving one's own drawing held still, so switching it off or on changes no pixel; the CSS glows show before that drawing is ready and where it can't be made (amended 2026-12-16) | SETTINGS-032, SETTINGS-039, SETTINGS-042, SETTINGS-045, SETTINGS-046 |
| The theme change | 600 ms between old and new colours, on the standard easing; with reduced motion, one frame. Judged by watching, in the running prototype | SETTINGS-020, SETTINGS-021 |
| Text size | 100%, 115% and 130% of every token's size. The window keeps its size and scrolls; the sidebar's rows grow with their text. 200% zoom holds at Largest. No word of the shell's or an app's own text breaks across lines and no label wraps or is clipped, at any size on any screen (amended 2026-12-16): a dock item grows with its name; the home screen's column is `max(icon + space-3, font-size-small × 5.85)`, 76 px at Default, so Larger and Largest give fewer columns; the Terminal's pocket keys take as many columns as hold `projects` at the chosen size; Files' item count and space each stay on one line, the space going under the count when there's no room, and Files' mark column holds `read only` on one line; on a phone a dialog opens over the visible part of a scrolled section | SETTINGS-052, SETTINGS-073 |

## Desktop shell

### The window

```
+-- Settings --------------------------------------------------------- [Show specs] --+
| [x] [-] [^]                           Settings                                       |
+----------------------------------------------------------------------------------------+
| ░ Appearance    |  Appearance                                                         |
|   Accessibility |  Theme                                                              |
|   Data          |  (hint)                                                             |
|   About         |  ( ◉ Graphite ) ( Ocean ) ( Ember )                                 |
|                 |  ( Forest ) ( Violet )                                              |
|                 |  ---------------------------------------------------------------   |
|                 |  Moving wallpaper                                       [ ●━ ]      |
+----------------------------------------------------------------------------------------+
```

The menu bar shows the app's name, **Settings**, beside Window. The window opens focused, with the
CV window behind it, and focus goes to the section's heading.

### D01 · Appearance (Graphite, the default)

```
|   Appearance    |  Appearance                                                         |
|   ...           |  Theme                                                              |
|                 |  Colours the wallpaper and the accents of the shell and its apps.   |
|                 |  The CV keeps its own look.                                         |
|                 |  +--------+   +--------+   +--------+                               |
|                 |  | ◉   ✓  |   |        |   |        |   (thumbnails: wallpaper,     |
|                 |  +--------+   +--------+   +--------+    a window in the accent,    |
|                 |  Graphite      Ocean        Ember         a dock pill)              |
|                 |  +--------+   +--------+                                            |
|                 |  Forest        Violet                                               |
|                 |  -------------------------------------------------------------    |
|                 |  Moving wallpaper                                        [ ●━ ]     |
|                 |  Two soft lights drift behind the windows and move away from the   |
|                 |  pointer.                                                           |
```

Arrow keys move through the presets and choose as they go; Home and End go to the first and last.
Choosing announces "Theme: Ocean" once.

### D02 to D05 · Each preset selected

Ocean, Ember, Forest and Violet: the same frame as D01 with that preset ringed and ticked, and the
wallpaper, the menu bar's accents, the sidebar's tint, the focus ring, the switch and the dock's
open marks in the preset's colours. The CV window doesn't change (SETTINGS-018).

### D06 · Moving wallpaper off by choice

```
|  Moving wallpaper                                                        [ ━○ ]     |
```

The still wallpaper shows. The switch can be turned back on.

### D07 · Moving wallpaper unavailable: motion is reduced

```
|  Moving wallpaper                                                        [ ━○ ] dim |
|  ⓘ Turned off because motion is reduced.                                            |
```

The switch shows off and can't be changed. The visitor's own choice is kept, so the movement
returns when the reduction ends if they had it on.

### D08 · Moving wallpaper unavailable: this browser can't draw it

```
|  Moving wallpaper                                                        [ ━○ ] dim |
|  ⓘ This browser can't draw the moving wallpaper.                                    |
```

No error and nothing else changes.

### D09 · Accessibility

```
|   Accessibility |  Accessibility                                                      |
|                 |  Motion                                                             |
|                 |  Reduces animation and movement across the site, including the     |
|                 |  moving wallpaper.                                                  |
|                 |  [✓ Follow system │ Always reduce ]                                 |
|                 |  Transparency                                                       |
|                 |  Solid makes the dock, menus and windows opaque.                    |
|                 |  [✓ Follow system │ Solid ]                                         |
|                 |  Text size                                                          |
|                 |  Scales the text of the shell and its apps. The CV keeps your       |
|                 |  browser's text size.                                               |
|                 |  [✓ Default │ Larger │ Largest ]                                    |
```

### D10 · Motion reduced by the system

```
|                 |  Motion                                                             |
|                 |  Your device asks for less motion, so this stays on.               |
|                 |  [ 🔒 Reduced by your system ]                                      |
```

The value is fixed and can't be changed.

### D11 · Choices made

The same frame with Always reduce, Solid and Larger ticked. Solid turns the dock, menus and windows
opaque at once; Larger grows every text to 115%.

### D12 · Data

```
|   Data          |  Data                                                               |
|                 |  +-------------------------------------------------------------+   |
|                 |  | Your files                    2 folders, 4 files · 38 KB    |   |
|                 |  | Playground code and options              1 program · 12 KB  |   |
|                 |  +-------------------------------------------------------------+   |
|                 |  ⓘ The site keeps these on this device. None of it leaves your     |
|                 |    device.                                                          |
|                 |  --------------------------------------------------------------   |
|                 |  Reset my files                                  [ Reset my files… ]|
|                 |  Removes the files and folders you made. Settings and the          |
|                 |  Playground stay.                                                   |
|                 |  Reset settings                                 [ Reset settings… ] |
|                 |  Puts every setting back: Graphite, moving wallpaper on, ...        |
```

### D13 · Data with nothing saved

Each row reads "nothing saved" in the quieter text colour: no files, no Playground code.

D12 has no row for the settings or the open windows (amended 2026-12-16 at the owner's review).

### D14 · Reset my files

```
|  :::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::   |
|  :::::   +---------------------------------------------------------+   :::::::::  |
|  :::::   | Reset my files?                                         |   :::::::::  |
|  :::::   | This removes the 2 folders and 4 files you made, in     |   :::::::::  |
|  :::::   | every app. The site's own files stay. The Playground's  |   :::::::::  |
|  :::::   | code is not touched.                                    |   :::::::::  |
|  :::::   |              [ Keep them ]  ( Reset )                   |   :::::::::  |
```

Files' own dialog and words, lent. Keep them is focused; Escape chooses it. After either, focus
returns to Reset my files. Settings are not touched.

### D15 · Reset settings

```
|  :::::   | Reset settings?                                         |   :::::::::  |
|  :::::   | Theme goes back to Graphite, the moving wallpaper turns |   :::::::::  |
|  :::::   | on, motion and transparency follow your system and text |   :::::::::  |
|  :::::   | size is Default. Your files and the Playground's code   |   :::::::::  |
|  :::::   | are not touched.                                        |   :::::::::  |
|  :::::   |        [ Keep my settings ]  ( Reset settings )         |   :::::::::  |
```

After Reset settings the shell returns to Graphite at once, over 600 ms.

### D16 · Settings can't be kept

```
| ⚠ This browser can't keep your settings. They work until you close this page.  [x]  |
|   Data          |  Data                                                              |
|                 |  | Settings                                        nothing saved |  |
```

Only in Data, and only when site storage is off or full or a write was refused. Every choice still
works for the visit.

### D17 · About

```
|   About         |  About                                                              |
|                 |  Site         Alex Profir                                           |
|                 |  CV           Open the CV                                           |
|                 |  Repository   Source on GitHub ↗                                    |
|                 |  Build        6c7ba65 · 15 December 2026                            |
```

"Show specs" is in the window's title bar, as every app has it.

### D18 · Settings couldn't load

```
| ✕ Settings couldn't load.                                       [ Try again ]       |
```

The shell is untouched, and the settings already applied stay applied.

### D19 · The menu bar's site menu

```
| [▢] Settings  Window
| +------------------------+
| | ░ About this site      |
| |   Settings…            |
| |   Open the CV as a page|
| |   Source code on GitHub ↗|
| +------------------------+
```

Choosing Settings… opens the window, or brings it forward when it is open.

### D20 · The app icons

The five icons at the dock's 48 px, the home screen's 64 px and a large 128 px, to show the
Settings icon beside the others: the only grey tile, with a white cog on it.

## Mobile shell

### P01 · The home screen

```
|            Alex Profir               |
|  [CV]  [Terminal]  [Playground]  [Files] |
|  [Settings]                          |
|              ( About this site )     |
```

Settings begins the second row of the four-column grid.

### P02 · The list

```
| < Home          Settings      [Specs]|
| +----------------------------------+ |
| | ◔ Appearance                   > | |
| | ☺ Accessibility                > | |
| | ≡ Data                         > | |
| | ⓘ About                        > | |
| +----------------------------------+ |
```

Each row is 48 px. At 320 px wide the same.

### P03 · Appearance

```
| < Home          Settings      [Specs]|
| < Settings                           |
| Appearance                           |
| Theme                                |
| Colours the wallpaper ...            |
| +-----------+  +-----------+         |
| | ◉  ✓      |  |           |         |
| +-----------+  +-----------+         |
| Graphite        Ocean                |
| (Ember, Forest, Violet)              |
| -----------------------------------  |
| Moving wallpaper             [ ●━ ]  |
```

Also at 320 × 568 and 812 × 375 in landscape, where the content scrolls under the header.

### P04 · A preset chosen on a phone

Violet ringed and ticked, the wallpaper and the controls in Violet, scrolled to the bottom.

### P05 · Moving wallpaper unavailable

The switch dimmed and off with "Turned off because motion is reduced." under it.

### P06 · Accessibility

D09 in one column, with 48 px choices.

### P07 · Motion reduced by the system

D10 in one column.

### P08 · Data

D12 in one column: the sizes keep to one line, the names wrap.

### P09 · Reset settings and P10 · Reset my files

Files' dialog in the window's content, its buttons stacked and 48 px high, the safe one on top.

### P11 · Settings can't be kept

D16's notice under the Back row.

### P12 · About

D17 in one column.

### P13 · Settings couldn't load

D18 under the header.

### P14 · The title bar at 200% text zoom

At 320 × 640 with the text zoomed to 200%, Home, the name and Specs don't fit on one line, so the
name, Home and Specs take a row each, in their order:

```
| < Home                             |
|              Settings              |
|                             [Specs]|
| < Settings                         |
```

The same for every app's full-screen view. Assumed 2026-12-16, unsigned (review.md's addendum on
the title bar).

## Site text

Every word below is `siteText.settings` (the bundle's words) or `siteText.os` (the shell's), and none
is written anywhere else.

| Key | Text |
|-----|------|
| App name, menu title, dock and home label | Settings |
| Site menu item | Settings… |
| Sections | Appearance · Accessibility · Data · About |
| Back (phone) | Settings |
| Theme label | Theme |
| Theme hint | Colours the wallpaper and the accents of the shell and its apps. The CV keeps its own look. |
| Presets | Graphite · Ocean · Ember · Forest · Violet |
| Announcement | Theme: {name} |
| Moving wallpaper label | Moving wallpaper |
| Moving wallpaper hint | Two soft lights drift behind the windows and move away from the pointer. |
| Reason, motion reduced | Turned off because motion is reduced. |
| Reason, no graphics | This browser can't draw the moving wallpaper. |
| Motion | Motion · Follow system · Always reduce · Reduced by your system |
| Motion hint | Reduces animation and movement across the site, including the moving wallpaper. |
| Motion hint, system | Your device asks for less motion, so this stays on. |
| Transparency | Transparency · Follow system · Solid |
| Transparency hint | Solid makes the dock, menus and windows opaque. |
| Text size | Text size · Default · Larger · Largest |
| Text size hint | Scales the text of the shell and its apps. The CV keeps your browser's text size. |
| Data rows | Your files · Playground code and options |
| Data values | {n} folders, {n} files · {size} / {n} program · {size} / nothing saved |
| Data line | The site keeps these on this device. None of it leaves your device. |
| Reset my files | Reset my files · Removes the files and folders you made. Settings and the Playground stay. · Reset my files… |
| Reset settings | Reset settings · Puts every setting back: Graphite, moving wallpaper on, motion and transparency following your system, text size Default. · Reset settings… |
| Reset my files dialog | Files' own: "Reset my files?", its text, Keep them, Reset |
| Reset settings dialog | Reset settings? · Theme goes back to Graphite, the moving wallpaper turns on, motion and transparency follow your system and text size is Default. Your files and the Playground's code are not touched. · Keep my settings · Reset settings |
| Not-kept notice | This browser can't keep your settings. They work until you close this page. |
| Dismiss | Dismiss |
| About | Site · Alex Profir · CV · Open the CV · Repository · Source on GitHub · Build · {hash} · {date} |
| Load failure | Settings couldn't load. · Try again |

## Accessibility

- **Names and roles**: the sidebar is a `nav` of buttons with `aria-current="page"` on the current
  one; the picker is a `radiogroup` named Theme with five `radio`s; the switch is a `switch`; each
  segmented group is a `radiogroup` named by its label. The phone's list rows are buttons.
- **Keys**: Tab goes through the sidebar, then the panel's controls in order. In the picker and the
  segmented groups the Arrow keys move and choose, Home and End go to the first and last, and only
  the chosen one is in the tab order (roving tabindex). Space toggles the switch.
- **Focus**: opening the window focuses the section's heading. A dialog focuses its safe button
  and returns focus to the button that opened it. Every focus ring is the shell's focus colour, in
  the preset's hue, and passes 3:1 on every surface and on the brightest wallpaper.
- **Not by colour alone**: the selected preset has a ring, a check and a bold name; a chosen option
  has a fill, a tick and bold; an unavailable control has dimming and a reason in words; the
  current section has a tint, an edge and `aria-current`.
- **Reasons**: a disabled switch is `aria-disabled` with `aria-describedby` on its reason, so a
  screen reader reads it with the switch.
- **Motion**: with reduced motion, the theme change is one frame and no wallpaper moves.
- **Touch**: every control on a phone is at least 48 px high.
- **Forced colors**: every border, ring and state keeps a visible edge; the icon uses `Canvas` and
  `CanvasText` as the others do.
