# Settings — design

Brainstormed 2026-12-15 with the owner. Next step: feed this into `speckit-specify` as
feature 012 (011 is the last number used). Status: approved by the owner 2026-12-15 and
specified as `specs/012-settings/spec.md`.

## Intent

The vision lists Settings as an app on both shells ("theme, wallpaper and accessibility
preferences such as reduced motion"), second in the planned order after Spotlight. The 005 spec
and the 003 token spec both reserve work for it: choosing a theme, a site-level reduced-motion
setting, and remembering preferences between visits.

The owner wants a Settings app that feels like Windows' theme picker: choose a preset, and the
wallpaper and the app accents change together. The background gains a moving mode with two
glowing balls that behave like objects in water. The point is a pleasant, polished feel that
also shows the project's habits (tokens, contrast checks, reduced motion, offline) at work. It
is a CV site, not an application, so nothing in Settings should feel like admin.

## Goals

- A **Settings app**, with a dock icon on desktop and a home-screen icon on phones, plus a
  "Settings…" entry in the desktop menu bar beside "About this site".
- **Theme presets**: five, each a wallpaper glow pair and an accent set, chosen from a picker.
- A **moving wallpaper** switch: two balls drift, push each other and react to the pointer,
  underwater-slow and smooth.
- **Smooth theme changes**: switching preset animates, on the UI and the wallpaper together.
- **Accessibility preferences** at site level: motion, transparency, text size.
- **Data**: say what the site remembers on this device, and reset it.
- Preferences are remembered on the device and applied before first paint.

## Non-goals and anti-goals

- No light theme. The site stays dark; theme means accent and wallpaper presets only.
- No export of files, no dock options, no per-app font sizes, no analytics opt-out, no install
  control (the vision keeps install for after the public release). Any can come later.
- No easter eggs or game: the balls are an ambient background, never a toy with a score or
  goal (vision non-goals).
- No showing off vgpu: it is used because it suits the effect, not to be a feature.
- Anti-goal: a preset that is pretty but fails WCAG 2.2 AA. A failing preset must fail CI.
- Anti-goal: a motion setting that still animates when the visitor asked for less.
- Search from Spotlight is later; Settings only needs to be findable by name and, later,
  by its sections.

## Constraints

- Both shells and `/cv` keep WCAG 2.2 AA and Lighthouse 90+; `/cv` stays server-rendered and
  works without JavaScript (the moving wallpaper and presets are the shells' only).
- Works offline: everything, including vgpu, ships from the site's own origin (005 FR-054).
- Forced colors: the wallpaper is decoration and goes, as 005 says; presets do nothing there.
- Reduced motion (005 FR-046) wins over every animation added here.
- Settings amend 005 and 006, which say nothing is remembered between visits except the
  visitor's files; the feature updates those lines.
- Preferences live on the device and are reset by "Reset settings", following how Files (010)
  keeps the visitor's files.

## Approaches considered

### Moving background

- **A. vgpu shader on a full-screen canvas behind the shell** — chosen. The balls are drawn by a
  small shader at low resolution; physics runs in a few lines of script and sends positions as
  uniforms. Where WebGPU is missing, today's CSS glows stay.
- B. Plain Canvas2D: looks identical and works everywhere, no dependency. Not chosen: the owner
  prefers vgpu for its reputation and does not worry about bundle size.
- C. vgpu with a Canvas2D fallback: everyone sees motion, but two render paths for two soft
  circles. Not chosen.

The renderer sits behind one small interface (start, stop, set colours, set positions) so
swapping to B later is a one-file change. vgpu is pre-1.0 (0.6.0 at the time of writing) and
WebGPU only, so pin the version and accept that visitors without WebGPU, probably some phones,
keep the static wallpaper.

### Theme change animation

- **A. Registered colour properties with CSS transitions, and the balls' colours eased in the
  render loop over the same time** — chosen. The theme's colour tokens are registered
  (`@property`, type colour) so a change of the theme attribute interpolates every use of them
  at once, with no JavaScript per frame for the UI, and the wallpaper eases its uniforms with the
  same duration and curve, so everything moves together.
- B. View Transitions cross-fade: simple, but it freezes the page behind a snapshot while the
  balls are moving and cannot animate the live canvas. Not chosen.
- C. JavaScript interpolating every token each frame: repaints everything from script and is
  the least smooth. Not chosen.

### Settings placement

An app with a dock icon plus a menu entry that opens the same window, over a window that only
opens from the menu like About. Settings will grow (reset, later install and Spotlight sections),
and the vision already lists it as an app.

## What the owner decided

### Theme presets

Five presets, one theme group in the 003 token system (the check already compares every theme
combination, and the first release ships one theme per group):

1. Graphite — today's indigo and teal. The default.
2. Ocean — cyan and deep blue.
3. Ember — orange and rose.
4. Forest — green and lime.
5. Violet — purple and magenta.

A preset swaps the two ball colours and the shared accent tokens (shell accent, focus ring,
selection, Playground primary button, Terminal and code selection). Surfaces, text, layout and
code syntax colours do not change. The picker shows five thumbnails in Appearance: a dark
wallpaper with its two glows and a small window with the accent bar; selected has a ring and a
check; each is a radio button. Thumbnails are still images of the start positions.

The static wallpaper fallback uses the preset's two colours too.

### Moving wallpaper

A switch under the picker. On by default, off when motion is reduced.

The two balls are a mirrored pair about the centre of the screen: ball B is always at the
point opposite ball A, so any displacement of one is the exact opposite displacement of the
other. Pushing one left to right moves the other right to left; pushing one down moves the other
up. Either ball can be pushed, and both move.

- Start: where today's glows sit, top left (indigo-like) and bottom right (teal-like), so the first
  moving frame matches the static wallpaper.
- Idle: a slow, damped drift, like water: speed builds and fades gently and never snaps.
- Pointer: moving the pointer near a ball pushes it away, with a lag and a soft falloff, so the ball glides off and settles. On phones, dragging a finger does the same; there is no hover.
- Keep-out: a soft zone around the centre stops the pair crossing through each other; a ball
  pushed toward the middle slides around the zone.
- Edges: soft walls. Both balls meet opposite walls together and bounce back with energy loss.
- Pauses while the tab is hidden; stops when the switch is off, motion is reduced, or WebGPU
  is unavailable or lost (the static wallpaper returns).

### Smooth theme change

Changing preset animates the UI accents and the ball colours together over one slow duration
(proposed 600 ms, from a new motion token) on the site's standard easing. No transition on
first load or on hydration. If the visitor picks another preset mid-change, it retargets from
the current colour. With reduced motion the change is instant. The picker's thumbnails do not
animate.

### Settings (first version)

Appearance: theme presets, moving wallpaper.
Accessibility: motion (follow system, or always reduce), transparency (follow system, or solid),
text size.
Data: a plain list of what the site remembers on this device with its size; Reset my files
(Files already has this; Settings offers it too); Reset settings (returns to Graphite, moving
wallpaper default, system motion).
About: build and a link to the repository, and the "Show specs" control like the other apps.

Layout: on desktop a sidebar of sections in a window, like macOS System Settings; on phones a
grouped list, full screen, like iOS Settings.

## Calls I made, for the owner to check

- The first version leaves out the "maybe" items from the brainstorm (dock options, contrast
  beyond the system, per-app font sizes, analytics opt-out, install control).
- If motion is reduced, by the system or by Settings, the moving wallpaper is off and its
  switch is disabled with a one-line note.
- 600 ms for the theme change; 5 presets listed with proposed hues only, exact values to be
  tuned in the design gate until each passes contrast.
- Sidebar layout on desktop, grouped list on phones.
- Pin vgpu's version; no Canvas2D fallback in the first version.
- Settings are stored the way Files keeps files, unless the plan finds a reason not to.

## Left to the builder

- The exact hues and which tokens each preset swaps, as 003's check and the design review allow.
- The physics constants (damping, force falloff, keep-out radius), tuned by feel in a prototype,
  and a pure physics module testable on its own: the mirror invariant, the keep-out zone and
  the bounds are what a test should catch.
- How WebGPU is detected, how device loss is handled, canvas resolution and pixel ratio.
- Writing the amendments to 005 and 006, the mockups and the design review that the
  constitution requires for both shells, and the data-req attributes.
- The text size steps (proposed: default, larger, largest) and how they reach the shells.
- Reset my files and Reset settings ask for confirmation like Files' own Reset does (010).
- Accessible names and keyboard behaviour for the picker (a radio group), the switch and the
  sidebar; Settings must be fully usable without a pointer.
