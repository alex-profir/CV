# Settings
prefix: SETTINGS
code: packages/web/src/apps/settings, packages/web/src/settings, packages/web/src/wallpaper, packages/web/src/os/session.ts, packages/web/test/settings

An app where the visitor sets how the site looks and behaves for them: one of five dark themes, a
moving wallpaper, and motion, transparency and text size. It also shows what the site keeps on their
device, resets it, and brings the open windows back on a reload.

**Shells**: desktop and mobile. On phones Settings opens full screen as a grouped list, a finger
pushes the wallpaper's balls as the pointer does, and there is no menu bar entry.

**Offline**: everything works after one complete online visit, the moving wallpaper included where
the browser can draw it. Only the repository link in About needs the network, as it leaves the site.

## The app

### SETTINGS-001 An app in both shells
The site MUST offer a Settings app that declares both shells, so the dock and the home screen show
it in the order the approved design sets (SHELL-003). It MUST open, come to the front, minimize and
close as every app does in each shell (SHELL-012, SHELL-032 to SHELL-035), with one window on
desktop and full screen on phones. Nothing of its window MUST load until it is opened; applying the
saved settings is separate (SETTINGS-016).

### SETTINGS-002 Settings in the site menu
On desktop, the menu bar's site menu MUST offer "Settings…" beside "About this site". Choosing it
MUST open Settings, or bring its window forward, as the dock does.

### SETTINGS-003 Four sections
Settings MUST have the sections Appearance, Accessibility, Data and About. On desktop they MUST be a
list beside the content of the chosen one. On phones they MUST be a grouped list, each opening full
screen with a way back. The first version MUST NOT offer an export of files, dock options, contrast
beyond the system's, per-app font sizes, an analytics opt-out or an install control. The Terminal
and the Playground keep their own options in their apps, and Settings MUST NOT add a setting for
either.

### SETTINGS-004 About and the running version
About MUST show the site's name, a link to `/cv`, a link to the repository and the version the site
is running: the release, such as "v1.0.0", the commit it was built from and that commit's day,
linked to the commit in the repository. Settings MUST have "Show specs" as every app does
(INSPECT-001).

## Themes

### SETTINGS-010 Five dark presets
Settings MUST offer exactly five presets, in this order: Graphite, Ocean, Ember, Forest and Violet.
Graphite, today's look, MUST be the default. Every preset MUST be a dark theme. There MUST be no
light theme, and the site MUST stay as it is when the system asks for a light colour scheme.

### SETTINGS-011 What a preset changes
A preset MUST set exactly two things: the colours of the wallpaper's two glows, and the accent
colours the apps share, which are the shell's accent, the focus indicator, the text selection, the
Playground's primary button and the selection in the Terminal and in code. A preset MUST NOT change
any surface, text colour, layout, size or code syntax colour.

### SETTINGS-012 Presets live in the tokens
The presets' values MUST live in the design tokens' sources as themes of the tokens' theme mechanism
(TOKENS-023), with Graphite active by default, so that the tokens check covers every preset. No
component or style MUST hold a literal colour for a preset.

### SETTINGS-013 Contrast in every preset
In every preset, every pair of text and background colours MUST meet WCAG 2.2 Level AA, 4.5:1 for
text and 3:1 for controls, focus indicators and other meaningful graphics, in both shells and in
every app. An automated check MUST fail the build, naming the preset and the pair, when one does
not.

### SETTINGS-014 Presets shown as thumbnails
Appearance MUST show the presets as one group of choices, each with its name and a thumbnail of its
wallpaper with a small window showing its accent. The selected preset MUST be told apart by more
than colour. The thumbnails MUST show the glows at their start positions and MUST NOT move.

### SETTINGS-015 A preset applies at once
Choosing a preset MUST apply it at once to the shell, every open window and the wallpaper, in both
shells.

### SETTINGS-016 Kept preset on the first paint
The chosen preset MUST be kept on the device and applied before the first paint, so the first paint
of a later visit is already in it, and no other preset flashes first.

### SETTINGS-017 The still wallpaper's colours
The still wallpaper MUST use the chosen preset's two glow colours.

### SETTINGS-018 The CV page never changes
`/cv` MUST NOT change with the preset or any other setting, and MUST still read in full without
JavaScript.

## Smooth theme change

### SETTINGS-020 Colours change in one motion
When the visitor changes the preset, the accent colours and the wallpaper's glows MUST move together
from their old to their new colours over one duration of 600 ms, give or take 100 ms, on the site's
standard easing, with no step, flash or overshoot, so the change reads as one motion.

### SETTINGS-021 One token for the duration
The duration MUST be a motion token, slower than the shell's other motion, so it is set in one
place.

### SETTINGS-022 When the change is animated
The change MUST be animated when the visitor makes it, in Settings or by Reset settings. It MUST NOT
be animated on first load, on hydration, on a shell switch, or when the stored choice is applied
before the first paint. Choosing the preset already chosen MUST change nothing and animate nothing.

### SETTINGS-023 A new choice mid-change
A new choice, or Reset settings, made while a change is running MUST turn from the colours showing
at that moment to the new ones, with no jump.

### SETTINGS-024 Instant under reduced motion
When motion is reduced (SETTINGS-050), the change MUST be instant, in one frame, with no fade.

### SETTINGS-025 The change interrupts nothing
The change MUST NOT hold anything up: focus stays where it was, the visitor can go on using the
site, and a screen reader is told "Theme: Ocean" or the like once, as the change starts, in site
text.

### SETTINGS-026 Open apps change in place
The change MUST apply to windows and apps already open, and to the Terminal and the Playground's
editor, without reloading them or losing their state.

## Moving wallpaper

### SETTINGS-030 The moving wallpaper switch
Appearance MUST hold a switch "Moving wallpaper", on by default, below the presets. When it is on,
the wallpaper's two glows MUST be two soft balls in the chosen preset's colours, drawn behind every
window, the dock and the menu bar, and moving as SETTINGS-031 to SETTINGS-038 set. When it is off,
the still wallpaper MUST show.

### SETTINGS-031 Balls as a mirrored pair
The two balls MUST be a mirrored pair about the centre of the screen: at every frame the second
ball's offset from the centre MUST be the opposite of the first's, to within 1 CSS pixel. A push on
either ball MUST move both.

### SETTINGS-032 Where the glows sit and start
The still wallpaper's two glows MUST sit opposite each other about the centre, and the balls MUST
start there, so turning the movement on changes nothing at first and the still wallpaper turning
into the moving one shows no jump. Once the balls have been stopped (SETTINGS-039, SETTINGS-042),
the glows MUST sit where they stopped for the rest of the visit, and the balls MUST start from there
when the movement goes on again, with no jump; a reload starts from the place kept (SETTINGS-045),
or from the places above when none is kept. Where the browser can draw the moving wallpaper and
forced colors are off, the still wallpaper is the moving one's own drawing held still, so a switch
off or on changes no pixel of it. The CSS glows show before that drawing is ready and where it can't
be made.

### SETTINGS-033 Slow, damped drifting
With no pointer near, the balls MUST drift slowly and never stop completely. Their movement MUST be
heavily damped, like objects in water: their speed MUST rise and fall gradually, never change at
once, and never exceed one quarter of the screen's shorter side per second, whatever pushes them.

### SETTINGS-034 The pointer pushes the balls
A pointer near a ball (mouse or pen), or a finger on the screen, MUST push that ball away from it,
with a lag and a falloff with distance, so the ball glides off and settles. The pointer anywhere on
the screen counts, including over a window. The wallpaper MUST NOT take a pointer or touch event
from anything, so every click, drag and scroll works as it does without it.

### SETTINGS-035 Balls keep off the centre
Each ball's centre MUST stay at least a tenth of the screen's shorter side from the centre of the
screen. A ball pushed toward the centre MUST slide around that zone, and the two balls MUST never
cross.

### SETTINGS-036 Soft bounce at the edges
Each ball's centre MUST stay on the screen. At an edge a ball MUST bounce back softly, losing
energy, and by SETTINGS-031 the other ball does so at the opposite edge at the same time.

### SETTINGS-037 Resizing and rotating the screen
When the screen is resized or the phone rotated, the pair MUST keep its mirror and its zone, scaled
to the new size, and neither ball MUST end off screen.

### SETTINGS-038 Decoration, not a game
Nothing but the wallpaper MUST change with the balls: no score, goal, target or reaction elsewhere
in the site.

### SETTINGS-039 Wallpaper held under reduced motion
When motion is reduced (SETTINGS-050), the moving wallpaper MUST be off, the still wallpaper MUST
show, and the switch MUST show off, cannot be turned on, and say why in site text. The visitor's own
choice for the switch MUST be kept, so when the reduction ends the movement returns if they had it
on. Under reduced motion the still wallpaper is the drawing held where the balls stopped
(SETTINGS-032), so turning the reduction on or off changes no pixel of the wallpaper.

### SETTINGS-040 Browsers that can't draw it
Where the browser can't draw the moving wallpaper, or loses the ability to during a visit, the still
wallpaper MUST show, the switch MUST show off, cannot be turned on, and say in site text that this
browser can't draw it. No error MUST appear and nothing else MUST change.

### SETTINGS-041 Pausing while out of sight
The movement MUST pause while the tab is hidden, and while a full-screen app covers the wallpaper on
phones, and MUST go on from where it was, with no jump. When the moving wallpaper is off, or motion
is reduced, it MUST draw one frame after a change of place, colour or size and schedule nothing
else. It MUST use nothing at all where it can't be drawn and under forced colors.

### SETTINGS-042 Loading late and stopping gently
The moving wallpaper MUST NOT delay the first paint, when the shell is first interactive or when the
CV can be opened. It MUST start only after the shell is ready; until then the still wallpaper shows,
and the change to the moving one, and back, MUST be immediate, with no fade (SETTINGS-046).

What it needs MUST be loaded after the shell is ready wherever the browser can draw it and forced
colors are off, with the switch on or off and motion reduced or not, as it also draws the still
wallpaper (SETTINGS-032). Off or reduced, it moves nothing. It MUST never be loaded without WebGPU
or an adapter, or under forced colors. It MUST be downloaded in the background with the site's other
files, after the site has loaded, so it is kept for offline use.

When the visitor turns the movement off, the balls MUST ease to a halt through SETTINGS-033's
damping, within 2 seconds, and the still wallpaper MUST then show its glows where they stopped, with
no jump from the last moving frame. When motion becomes reduced, the balls MUST stop at once and
stay where they are.

### SETTINGS-043 No wallpaper in forced colors
With forced colors active the wallpaper, still or moving, MUST NOT be drawn (SHELL-047), the presets
MUST change nothing, and Settings MUST stay usable. The moving wallpaper MUST NOT be reachable by
keyboard or announced by a screen reader.

### SETTINGS-044 Contrast over the balls
Over any position of the balls, in every preset, the text and controls of the menu bar, dock,
windows and home screen MUST keep the contrast of SETTINGS-013, measured against the brightest part
of the balls.

### SETTINGS-045 The balls carry on after reload
The site MUST keep the first ball's place on the screen, its velocity and the drift's clock, and a
reload or later visit MUST carry on from them: the first paint shows the glows at the kept place,
and the moving balls go on from there. The kept place applies to the still wallpaper and under
reduced motion too. With none kept, or one that can't be read, SETTINGS-032's places apply.

### SETTINGS-046 No fade between wallpapers
The wallpaper MUST NOT fade. The drawing of the balls MUST replace the CSS glows in one frame, once,
when it is first ready, and the CSS glows MUST come back in one frame where it can't go on
(SETTINGS-040, SETTINGS-043). Turning the movement off or on swaps nothing: the same drawing stops
or goes on. SETTINGS-042's easing to a halt stays, as movement, and so does SETTINGS-020's theme
change.

## Accessibility preferences

### SETTINGS-050 Motion preference
Accessibility MUST offer Motion with "Follow system", the default, and "Always reduce". Always
reduce MUST give the whole site, the shells, every app and everything in this spec, the behavior
SHELL-046 sets for a system that asks for reduced motion. When the system asks for it, the control
MUST read "Reduced by your system" and MUST NOT let the visitor allow more motion.

### SETTINGS-051 Transparency preference
Accessibility MUST offer Transparency with "Follow system", the default, and "Solid". Solid MUST
give the dock, menus and every glass surface the solid look SHELL-068 sets for reduced transparency.

### SETTINGS-052 Three text sizes
Accessibility MUST offer Text size with "Default", "Larger" and "Largest", which scale the text of
the shells and every app to 100%, 115% and 130%. Everything MUST keep its function and fit, with
nothing overlapping or cut off, at each size, and SHELL-048's 200% zoom MUST still hold at Largest.
`/cv` keeps the browser's own text size.

### SETTINGS-053 Preferences apply at once and last
Each preference MUST apply at once and be kept and applied before the first paint, as SETTINGS-016
sets.

## Data and keeping

### SETTINGS-060 What the site keeps
Data MUST list, in plain words, what the site keeps on this device: the visitor's files with their
count and size, and the Playground's saved code and options, each saying "nothing saved" when it is
empty, and MUST say that none of it leaves the device. It MUST have no row for the settings or the
kept layout (SETTINGS-079).

### SETTINGS-061 Reset my files
Data MUST offer Reset my files, which MUST do exactly what Files' Reset my files does (FILES-026),
with the same confirmation, and which MUST leave the settings alone.

### SETTINGS-062 Reset settings
Data MUST offer Reset settings. After the visitor confirms, in a dialog that says what returns,
every setting MUST return to its default: Graphite, the moving wallpaper on, motion and transparency
following the system, text size Default. It MUST NOT touch the files or the Playground's code and
options, whose Reset is its own (PLAY-080).

### SETTINGS-063 When settings can't be kept
When the browser can't keep settings, because site storage is turned off or full or a write is
refused, every choice MUST still work for the visit and Settings MUST say in site text that the
settings won't be kept, as Files does for files (FILES-022). It MUST say so only then.

### SETTINGS-064 Changes reach other tabs
A change to a setting in one tab MUST be seen in every other open tab of the site within 2 seconds.

### SETTINGS-065 Settings never leave the browser
The visitor's settings MUST never leave their browser. The site MUST make no request that carries
them.

### SETTINGS-066 Unreadable settings are ignored
A stored setting the site doesn't recognize, or can't read, MUST be ignored and its default used,
with no error shown.

## Using Settings

### SETTINGS-070 Everything by keyboard
Every action in Settings MUST be possible with the keyboard alone on desktop: moving between
sections, choosing a preset with the arrow keys, setting every switch and choice, and both resets
and their confirmations, with focus visible throughout and returning where it was after a
confirmation closes.

### SETTINGS-071 What screen readers are told
A screen reader MUST be told each control's name, role and state, each preset's name and whether it
is selected, and the reason a control can't be changed (SETTINGS-039, SETTINGS-040, SETTINGS-050).

### SETTINGS-072 Single taps on phones
On mobile, every action MUST be reachable with single taps, with targets of at least 44 by 44 CSS
pixels.

### SETTINGS-073 Fits every screen and size
Settings MUST read without horizontal page scrolling from 320 CSS px wide and at 200% text zoom, and
MUST conform to WCAG 2.2 Level AA in every state, in both shells, in every preset and at every text
size, with the moving wallpaper on and off. At every text size, on every screen from 320 CSS px
wide, in portrait and landscape, on the phone and desktop shells, no word of the shell's or an app's
own text MUST break across lines and no text MUST be clipped or overlap: the dock, the home screen,
the menu bar, the title bars, Settings and the apps. The CV's prose, code and the Terminal's output
keep their own wrapping.

### SETTINGS-074 Works offline
Everything in Settings MUST work offline after one complete online visit, the moving wallpaper
included wherever the browser can draw it.

## Reopening

### SETTINGS-075 Windows come back after reload
The site MUST keep, for each window, its app or document, position, size, minimized and maximized
state and whether it shows its specs, with the stacking order and the focused window, and on a phone
the open app. A reload or later visit MUST restore them. There is no setting for this. App contents
(Terminal output, scroll positions, chosen section or folder, unsaved text) are not kept. An app
that loads or mounts after the restore MUST NOT take focus, or be raised, when its window isn't the
focused one.

### SETTINGS-076 Restoring in other conditions
With nothing kept, the first load is as SHELL-005 sets, with the CV open; with every window closed
when the visitor left, the desktop is empty. Windows MUST be fitted to a smaller screen. A window of
a deleted file is left out, or, if the files aren't ready at restore, opens and follows FILES-054's
handling of a deleted file. A layout kept in the other shell follows the shell switch of SHELL-002:
a phone opens the front window's app if it has a phone version, and the desktop places the phone's
app in its default position. A phone reload with an app open MUST reuse its history entry, so Back
goes home. A link to an app opens on top of the restored windows. Restoring plays no animation.

### SETTINGS-077 No flash of the default layout
The default layout MUST NOT show before the restored one. It is held back only when a layout is
kept, and MUST show after a delay through CSS alone if the shell's script never runs.

### SETTINGS-078 Where the layout is kept
The layout and the balls' place MUST be kept in the browser only, apart from the settings, written
when the page is hidden or left. A damaged or unreadable record, or blocked storage, gives the first
load of SETTINGS-076 with no error shown. With two tabs, the last one wins.

### SETTINGS-079 No layout row in Data
Data MUST NOT list the kept layout, and offers no reset of its own for it; closing windows empties
it.

## The dock's glass

### SETTINGS-080 (removed)

### SETTINGS-081 (removed)

### SETTINGS-082 (removed)

### SETTINGS-083 The dock bends the wallpaper
Where the browser can't bend any content behind an element but can draw the moving wallpaper, the
dock MUST bend the wallpaper behind it, moving or held still, drawn with the wallpaper's own
drawing. While a window is behind the dock there, that bending MUST NOT be drawn, so the window is
never painted over; the dock shows the glass without it.
