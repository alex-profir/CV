# Feature Specification: Settings

**Feature Branch**: `012-settings`

**Created**: 2026-12-15

**Status**: Approved

**Approved**: 2026-12-15 by the project owner.

**Amended**: 2026-12-17, with release 1.0.0: About shows the version, linked to its commit (FR-004).
Asked for by the owner.

<!--
  Status moves from Draft to Approved only when the project owner approves the spec.
  No code is written for this feature before then (Constitution I).
-->

**Input**: User description:

> Settings: an app in both shells (desktop OS shell and phone home screen), with a dock or home
> screen icon and, on desktop, a "Settings…" entry in the menu bar beside "About this site". The
> visitor chooses one of five dark theme presets, in a picker like Windows' theme settings. A
> preset sets the colours of the two glows in the background and the accent colours the apps share;
> the apps are otherwise the same. Changing a preset is animated, smooth and pleasant to the eye. A
> "Moving wallpaper" switch makes the two glows into two balls that drift, push each other and
> react to the pointer, slowly and smoothly as if underwater. The two balls are a mirrored pair:
> whatever one does, the other does the opposite, about the centre of the screen. The visitor also
> sets accessibility preferences (motion, transparency, text size), sees what the site remembers on
> their device, and can reset their files and their settings. There is no light theme, no export of
> files and no easter egg. Preferences are kept on the device and applied before the first paint.
> Follows docs/vision.md ('Settings', second in the planned order) and the constitution; the spec
> amends 005 and 006 where they say nothing is remembered or the theme and wallpaper are fixed.
> Brainstormed and approved by the owner on 2026-12-15, with the decisions and the reasons in
> `docs/superpowers/specs/2026-12-15-settings-design.md`. How the moving wallpaper is drawn, and
> how a theme change is animated, are for the plan.

## Clarifications

### Session 2026-12-15

- Q: Should Settings be an app or a window like "About this site"? → A: An app with its own dock
  and home screen icon, because it will grow; the desktop menu bar's site menu also offers
  "Settings…", which opens the same window (FR-001, FR-002).
- Q: Which themes? → A: Dark only. Five presets, each a pair of wallpaper glow colours and a set
  of shared accent colours: Graphite (today's look, the default), Ocean, Ember, Forest and Violet.
  A light theme is out (FR-010, FR-011).
- Q: How do the two balls behave? → A: As a mirrored pair about the screen's centre: pushing one
  left to right moves the other right to left, and pushing one down moves the other up. A soft
  zone around the centre keeps them from crossing (FR-031 to FR-036).
- Q: How must a theme change feel? → A: Smooth: the accents and the wallpaper's glows move
  together from the old colours to the new over one slow duration, and instantly when motion is
  reduced (FR-020 to FR-026).
- Q: Which settings are in the first version? → A: Appearance (theme, moving wallpaper),
  Accessibility (motion, transparency, text size), Data (what the site remembers, reset files,
  reset settings) and About. Not in it: export of files, dock options, contrast beyond the
  system's, per-app font sizes, an analytics opt-out, an install control (FR-003).
- Q: The `os` script had 148 bytes left of its budget, and the shell needs the Settings icon,
  its menu item, the wallpaper's host and a small starter. May the budget go up? → A: Yes, by up
  to 2,048 bytes gzipped, with the plan's estimate at about 1,500; the plan records the new cap
  and why. Approved by the owner 2026-12-15.
- Q: The site's service worker downloads every file of the site in the background after load.
  Must the moving wallpaper's code be downloaded only when it is used? → A: No. It is *loaded*
  only when the switch is on and the browser can draw it, and downloaded in the background with
  the rest so it works offline. This amends FR-042. Approved by the owner 2026-12-15.
- Q: If the balls are moving and the visitor turns the moving wallpaper off, what happens to them?
  → A: They ease to a halt, smoothly, and stay where they stopped: the still wallpaper's glows sit
  there, and turning the movement on again starts from there. With reduced motion they stop at once
  and stay. Where they stopped is not kept across reloads. This amends FR-032, FR-039 and FR-042.
  Approved by the owner 2026-12-15.
- Q: Should a reload, or a later visit, carry on where the visitor left? → A: Yes. The balls keep
  their place and movement (FR-045), the wallpaper has no fade (FR-046), and the open apps and
  windows come back (FR-075 to FR-079). Liquid glass and morphing balls were mocked up, rejected and
  are out. This amends FR-032, FR-042 and FR-060. Design:
  `docs/superpowers/specs/2026-12-15-seamless-reload-design.md`. Approved by the owner 2026-12-15,
  who left an unattended run, said to assume spec and design changes approved, and reviews them
  afterwards.
- Q: That needs more than the `os` script's cap (158,748) and the inline script's 600 bytes. → A:
  Both may rise by what is measured plus the usual headroom, the `os` script to at most 160,796 and
  the inline script to at most 1,200. Same approval.

### Session 2026-12-16 (the owner's review of PR #72)

- Q: Forest's labels and bar text reach 4.41:1 over the brightest wallpaper. → A: Dim Forest's
  glow until they pass 4.5:1, then land the brightest-wallpaper model. This amends FR-044's
  measure and Forest's colours. Approved by the owner 2026-12-16; the exact value
  (`#4ade805e`) is reported to them afterwards.
- Q: Does Data need the "Open windows" row and the row saying how many settings there are? → A: No,
  the owner dislikes both (read as: remove both; the reset buttons and the line that none of it
  leaves the device stay; the layout is still kept and restored). This amends FR-060 and FR-079.
- Q: Something changes between the balls when the switch goes on or off. → A: Still and moving must
  look exactly the same at the same places, if possible. The cause is that the browser dithers the
  CSS gradients and the canvas has none, so the same drawing draws both: held still when off. This
  amends FR-032, FR-039, FR-041, FR-042 and FR-046.
- Q: What else? → A: The stacking order and the focused window survive a reload (FR-075); a deleted
  file's notice in the Playground goes once the text is saved to a new file (010 FR-054); no text
  breaks a word or is clipped at any text size on any screen (FR-073).

- Q: Should the dock look like current macOS's liquid glass, and may the wallpaper's drawing library
  do it? → A: Yes, both: vgpu bends the wallpaper where only it can, and browsers that can bend any
  content keep doing so for windows too. The owner saw a mockup on the built desktop and approved it
  ("looks and feels right"), asking that the borders blend more. This amends 005 FR-068. Approved by
  the owner 2026-12-16.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose a theme and watch the site change (Priority: P1)

A visitor opens Settings from the dock or the home screen, sees five themes as thumbnails, picks
Ocean, and the whole site, the shell, every open window and the wallpaper's glows, eases from
indigo and teal to cyan and blue. They come back next week and the site opens in Ocean from the
first frame.

**Why this priority**: it is the visible point of the feature and the part the owner wants to be
pleasant. Everything else in Settings can ship after it.

**Independent Test**: open Settings, choose each preset and confirm the accents and glows change
together and smoothly; reload and confirm the first paint is in the chosen preset; with reduced
motion, confirm the change is instant.

**Acceptance Scenarios**:

1. **Given** the site on its first visit, **When** the visitor opens Settings, **Then** Graphite is
   selected and all five presets are shown, each as a thumbnail of its wallpaper with a small
   window showing its accent.
2. **Given** Settings is open beside the CV, **When** the visitor chooses Ocean, **Then** the
   accent colours of both windows and the wallpaper's glows move from their old to their new
   colours together, in about 0.6 seconds, with no step or flash, and Ocean is shown as selected.
3. **Given** the visitor chose Ember, **When** they reload the site, **Then** the first paint is
   already in Ember, with no flash of Graphite.
4. **Given** the visitor chose a preset a moment ago, **When** they choose another before the
   change ends, **Then** the colours turn from where they are to the new ones, with no jump.
5. **Given** the system, or Settings, asks for reduced motion, **When** the visitor chooses a
   preset, **Then** the colours change at once with no fade.
6. **Given** any preset is chosen, **When** the visitor opens `/cv`, **Then** it looks as it always
   does.

---

### User Story 2 - A moving wallpaper that feels like water (Priority: P2)

A visitor turns on the moving wallpaper, or leaves it on. The two glows are now two soft balls,
always on opposite sides of the screen, drifting slowly. Moving the pointer near one nudges it
away, slowly and with a lag, and the other ball slides the opposite way. They never cross and
never leave the screen.

**Why this priority**: it is the feature's showpiece, but the site is complete without it, so it
follows the themes that give it its colours.

**Independent Test**: turn the switch on and move the pointer around a ball; sample the two balls'
positions over a minute and confirm they stay mirrored, apart and on screen; turn on reduced motion
and confirm nothing moves.

**Acceptance Scenarios**:

1. **Given** the switch is on, **When** the visitor does nothing, **Then** the balls drift slowly
   and never stop completely, and the first moving frame shows the glows where the still wallpaper
   has them.
2. **Given** the pointer comes near the first ball from its left, **When** it moves toward the
   ball, **Then** the ball glides to the right, and the second ball glides to the left by the same
   amount.
3. **Given** the pointer pushes the first ball downward, **When** it keeps pushing, **Then** the
   second ball moves upward.
4. **Given** the first ball is pushed toward the centre of the screen, **When** it gets near,
   **Then** it slides around a soft zone there and the pair never cross.
5. **Given** a ball reaches the edge of the screen, **When** it is pushed on, **Then** it bounces
   back softly, and the other ball does so at the opposite edge at the same time.
6. **Given** a phone, **When** the visitor drags a finger on the home screen, **Then** the balls
   react as to a pointer, and the home screen's own touch actions still work.
7. **Given** the system, or Settings, asks for reduced motion, **When** the site opens, **Then**
   the wallpaper is still, the switch shows off and cannot be turned on, and says why.
8. **Given** a browser that can't draw the moving wallpaper, **When** the site opens, **Then** the
   still wallpaper shows, the switch cannot be turned on and says why, and nothing else is
   affected.
9. **Given** the switch is on and the tab is hidden, **When** the visitor returns, **Then** the
   balls go on from where they were, with no jump.

---

### User Story 3 - Accessibility preferences (Priority: P3)

A visitor who finds the site too busy sets motion to Always reduce. Another asks for solid
instead of glass surfaces. A third makes the text larger. Each change applies at once to the shells
and every app, and is kept.

**Why this priority**: the system's own settings already work (005), so these add a way to
set them for this site only; the site stays usable without them.

**Independent Test**: set each preference, confirm it changes the site at once and after a reload,
and check every state at each text size with the site's accessibility checks.

**Acceptance Scenarios**:

1. **Given** the system doesn't ask for reduced motion, **When** the visitor chooses Always reduce,
   **Then** every non-essential animation of the site is removed as 005 FR-046 sets, the moving
   wallpaper is off and the theme change is instant.
2. **Given** the system asks for reduced motion, **When** the visitor opens Accessibility, **Then**
   motion shows "Reduced by your system" and cannot be changed to allow more.
3. **Given** Transparency is Solid, **When** the visitor looks at the dock and menus, **Then**
   they are solid, as 005 FR-068 sets for reduced transparency.
4. **Given** Text size is Largest, **When** the visitor uses both shells, the CV, the Terminal, the
   Playground, Files and Settings, **Then** the text is larger and nothing overlaps, is cut off or
   hides a control.

---

### User Story 4 - See what the site remembers and reset it (Priority: P4)

A visitor opens Data and reads, in plain words, what the site keeps on their device: their files,
the Playground's code and options, and these settings, and that none of it leaves the device. They
can reset their files or their settings, each after a confirmation.

**Why this priority**: it makes the site's promise about storage visible and gives the visitor the
way out that Files already offers for their files.

**Independent Test**: save a file and change a setting, open Data and confirm both are listed;
reset the settings and confirm the file is still there; reset the files and confirm they are gone.

**Acceptance Scenarios**:

1. **Given** the visitor has made files and chosen Violet, **When** they open Data, **Then** it
   lists their files with their count and size, the Playground's saved code, and the settings, and
   says all of it stays on this device.
2. **Given** the visitor chooses Reset settings, **When** they confirm, **Then** every setting
   returns to its default, Graphite shows again with the same smooth change, and their files and
   the Playground's code stay.
3. **Given** the visitor chooses Reset my files, **When** they confirm, **Then** it does what
   Files' Reset my files does, and their settings stay.
4. **Given** the visitor cancels either confirmation, **Then** nothing changes.

---

### User Story 5 - Use Settings with a keyboard, a screen reader or touch, offline (Priority: P5)

A visitor uses Settings with only a keyboard, or with a screen reader, or with touch on a phone, or
with the network off after one online visit. Every setting can be read and changed, and says what
it is and what it is set to.

**Why this priority**: required by Constitution VI and VIII and WCAG 2.2 AA; it changes how the
screens are reached, not what they do.

**Independent Test**: do every action of Settings with the keyboard alone, with a screen reader,
and with touch; then turn the network off and repeat.

**Acceptance Scenarios**:

1. **Given** Settings is open on desktop, **When** the visitor uses only the keyboard, **Then** they
   can move through the sections and every control, choose a preset, set every switch and choice,
   and run both resets, with focus always visible.
2. **Given** a screen reader, **When** the visitor reaches the picker, **Then** each preset is
   announced by name with whether it is selected, and a switch that can't be changed says why.
3. **Given** a phone, **When** the visitor uses Settings, **Then** every action works with single
   taps on targets of at least 44 by 44 CSS pixels.
4. **Given** one online visit and then no network, **When** the visitor uses Settings, **Then**
   everything works, including the moving wallpaper where the browser can draw it.

### Edge Cases

- **A stored value the site doesn't know**, because it is damaged or a preset was removed in a
  later version: ignored, the default is used and no error is shown (FR-066).
- **Site storage off, full or refusing a write**: every choice works for the visit, and Settings
  says the settings won't be kept (FR-063). Browsers give no reliable sign of a private window, so
  no promise is made there.
- **Motion becomes reduced while the wallpaper moves** (the system changes, or the visitor sets
  Always reduce): the movement stops at once, and the still wallpaper shows at once with its glows where the balls
  were (FR-039, FR-042). The visitor's
  switch setting is kept, so lifting the reduction brings the movement back.
- **Reset settings while a theme change is running**: it retargets as a new choice does (FR-023).
- **The screen is resized or the phone rotated while the balls move**: the pair keeps its mirror
  and its zone, scaled to the new size, and neither ball ends off screen (FR-037).
- **A very small screen** (320 CSS px wide): the keep-out zone and the balls scale with the
  shorter side, so the pair still never crosses.
- **The phone shell has a full-screen app open**: the wallpaper is hidden, so the movement pauses
  there and goes on from where it was (FR-041).
- **A graphics failure mid-visit** (the browser takes the graphics device away): the still
  wallpaper returns, the switch says the browser can't draw it, and nothing else changes
  (FR-040).
- **Two tabs open**: a change in one is seen in the other within 2 seconds (FR-064).
- **The system asks for a light colour scheme**: the site stays dark, as it is now; no preset is
  light.
- **Forced colors are active**: the wallpaper is decoration and goes, as 005 FR-047 sets; presets
  change nothing there, and Settings stays usable.
- **The visitor chooses the preset already chosen**: nothing changes and nothing animates.
- **No JavaScript**: the shells need scripting, as 005 says; `/cv` is unchanged (FR-018).
- **Printing**: not designed, as for the shells (005).

## Requirements *(mandatory)*

<!--
  Requirement IDs are permanent (Constitution III): never reuse or renumber them.
  To drop a requirement, keep its line and mark it, e.g.
  "- ~~**FR-004**~~: Removed [DATE] - [reason]".
-->

**Traceability**: Every requirement below MUST be covered by at least one automated test that
references `012-settings-FR-###`. UI implementing a requirement carries
`data-req="012-settings-FR-###"` (Constitution III).

### Functional Requirements

**The app**

- **FR-001**: The site MUST offer a Settings app that declares both shells, so the dock and the
  home screen show it in the order the approved design sets (005 FR-003). It MUST open, come to the
  front, minimize and close as every app does in each shell (005 FR-012, FR-032 to FR-035), with
  one window on desktop and full screen on phones. Nothing of its window MUST load until it is
  opened; applying the saved settings is separate (FR-016).
- **FR-002**: On desktop, the menu bar's site menu MUST offer "Settings…" beside "About this site".
  Choosing it MUST open Settings, or bring its window forward, as the dock does.
- **FR-003**: Settings MUST have the sections Appearance, Accessibility, Data and About. On desktop
  they MUST be a list beside the content of the chosen one. On phones they MUST be a grouped list,
  each opening full screen with a way back. The first version MUST NOT offer an export of files,
  dock options, contrast beyond the system's, per-app font sizes, an analytics opt-out or an
  install control.
- **FR-004**: About MUST show the site's name, a link to `/cv`, a link to the repository and the
  version the site is running: the release, such as "v1.0.0", the commit it was built from and
  that commit's day, linked to the commit in the repository. Settings MUST have "Show specs" as
  every app does (007 FR-001).

**Themes**

- **FR-010**: Settings MUST offer exactly five presets, in this order: Graphite, Ocean, Ember,
  Forest and Violet. Graphite, today's look, MUST be the default. Every preset MUST be a dark
  theme. There MUST be no light theme.
- **FR-011**: A preset MUST set exactly two things: the colours of the wallpaper's two glows, and
  the accent colours the apps share, which are the shell's accent, the focus indicator, the text
  selection, the Playground's primary button and the selection in the Terminal and in code. A
  preset MUST NOT change any surface, text colour, layout, size or code syntax colour.
- **FR-012**: The presets' values MUST live in the design tokens' sources as themes of the
  tokens' theme mechanism (003), with Graphite active by default, so that the tokens check covers
  every preset. No component or style MUST hold a literal colour for a preset (Constitution IV).
- **FR-013**: In every preset, every pair of text and background colours MUST meet WCAG 2.2
  Level AA, 4.5:1 for text and 3:1 for controls, focus indicators and other meaningful graphics,
  in both shells and in every app. An automated check MUST fail the build, naming the preset and
  the pair, when one does not.
- **FR-014**: Appearance MUST show the presets as one group of choices, each with its name and a
  thumbnail of its wallpaper with a small window showing its accent. The selected preset MUST be
  told apart by more than colour. The thumbnails MUST show the glows at their start positions and
  MUST NOT move.
- **FR-015**: Choosing a preset MUST apply it at once to the shell, every open window and the
  wallpaper, in both shells.
- **FR-016**: The chosen preset MUST be kept on the device and applied before the first paint, so
  the first paint of a later visit is already in it, and no other preset flashes first.
- **FR-017**: The still wallpaper MUST use the chosen preset's two glow colours.
- **FR-018**: `/cv` MUST NOT change with the preset or any other setting, and MUST still read in
  full without JavaScript (Constitution VII).

**Smooth theme change**

- **FR-020**: When the visitor changes the preset, the accent colours and the wallpaper's glows
  MUST move together from their old to their new colours over one duration of 600 ms, give or
  take 100 ms, on the site's standard easing, with no step, flash or overshoot, so the change
  reads as one motion.
- **FR-021**: The duration MUST be a motion token, slower than the shell's other motion, so it is
  set in one place (Constitution IV).
- **FR-022**: The change MUST be animated when the visitor makes it, in Settings or by Reset
  settings. It MUST NOT be animated on first load, on hydration, on a shell switch, or when the
  stored choice is applied before the first paint.
- **FR-023**: A new choice, or Reset settings, made while a change is running MUST turn from the
  colours showing at that moment to the new ones, with no jump.
- **FR-024**: When motion is reduced (FR-050), the change MUST be instant, with no fade.
- **FR-025**: The change MUST NOT hold anything up: focus stays where it was, the visitor can go
  on using the site, and a screen reader is told "Theme: Ocean" or the like once, as the change
  starts, in site text.
- **FR-026**: The change MUST apply to windows and apps already open, and to the Terminal and the
  Playground's editor, without reloading them or losing their state.

**Moving wallpaper**

- **FR-030**: Appearance MUST hold a switch "Moving wallpaper", on by default, below the presets.
  When it is on, the wallpaper's two glows MUST be two soft balls in the chosen preset's colours,
  drawn behind every window, the dock and the menu bar, and moving as FR-031 to FR-038 set. When
  it is off, the still wallpaper MUST show.
- **FR-031**: The two balls MUST be a mirrored pair about the centre of the screen: at every frame
  the second ball's offset from the centre MUST be the opposite of the first's, to within 1 CSS
  pixel. A push on either ball MUST move both.
- **FR-032**: The still wallpaper's two glows MUST sit opposite each other about the centre, and
  the balls MUST start there, so turning the movement on changes nothing at first and the still
  wallpaper turning into the moving one shows no jump. Once the balls have been stopped (FR-039, FR-042), the glows
  MUST sit where they stopped for the rest of the visit, and the balls MUST start from there when
  the movement goes on again, with no jump; a reload starts from the place kept (FR-045), or from the
  places above when none is kept. *Amended 2026-12-15 (Session 2026-12-15): it said "a reload starts
  from the places above".*
  *Amended 2026-12-16 (Session 2026-12-16): where the browser can draw the moving wallpaper and
  forced colors are off, the still wallpaper is the moving one's own drawing held still, so a
  switch off or on changes no pixel of it. The CSS glows show before that drawing is ready and
  where it can't be made.*
- **FR-033**: With no pointer near, the balls MUST drift slowly and never stop completely. Their
  movement MUST be heavily damped, like objects in water: their speed MUST rise and fall
  gradually, never change at once, and never exceed one quarter of the screen's shorter side per
  second, whatever pushes them.
- **FR-034**: A pointer near a ball (mouse or pen), or a finger on the screen, MUST push that ball
  away from it, with a lag and a falloff with distance, so the ball glides off and settles. The
  pointer anywhere on the screen counts, including over a window. The wallpaper MUST NOT take a
  pointer or touch event from anything, so every click, drag and scroll works as it does without it.
- **FR-035**: Each ball's centre MUST stay at least a tenth of the screen's shorter side from the
  centre of the screen. A ball pushed toward the centre MUST slide around that zone, and the two
  balls MUST never cross.
- **FR-036**: Each ball's centre MUST stay on the screen. At an edge a ball MUST bounce back
  softly, losing energy, and by FR-031 the other ball does so at the opposite edge at the same
  time.
- **FR-037**: When the screen is resized or the phone rotated, the pair MUST keep its mirror and
  its zone, scaled to the new size, and neither ball MUST end off screen.
- **FR-038**: Nothing but the wallpaper MUST change with the balls: no score, goal, target or
  reaction elsewhere in the site.
- **FR-039**: When motion is reduced (FR-050), the moving wallpaper MUST be off, the still wallpaper
  MUST show, and the switch MUST show off, cannot be turned on, and say why in site text. The
  visitor's own choice for the switch MUST be kept, so when the reduction ends the movement
  returns if they had it on.
  *Amended 2026-12-16: under reduced motion the still wallpaper is the drawing held where the balls
  stopped (FR-032), so turning the reduction on or off changes no pixel of the wallpaper.*
- **FR-040**: Where the browser can't draw the moving wallpaper, or loses the ability to during a
  visit, the still wallpaper MUST show, the switch MUST show off, cannot be turned on, and say in
  site text that this browser can't draw it. No error MUST appear and nothing else MUST change.
- **FR-041**: The movement MUST pause while the tab is hidden, and while a full-screen app covers
  the wallpaper on phones, and MUST go on from where it was, with no jump. When the wallpaper is
  off, it MUST use nothing.
  *Amended 2026-12-16: off, or with motion reduced, it draws one frame after a change of place, colour
  or size and schedules nothing else; it uses nothing at all where it can't be drawn and under
  forced colors.*
- **FR-042**: The moving wallpaper MUST NOT delay the first paint, when the shell is first
  interactive or when the CV can be opened (Constitution VII). It MUST start only after the shell
  is ready; until then the still wallpaper shows, and the change to the moving one, and back, MUST
  be immediate, with no fade (FR-046). What it needs MUST be loaded
  only when it is on and the browser can draw it, and MUST be downloaded in the background with
  the site's other files, after the site has loaded, so it is kept for offline use. When the visitor turns the movement off, the balls MUST ease to a halt through
  FR-033's damping, within 2 seconds, and the still wallpaper MUST then show its glows where they
  stopped, with no jump from the last moving frame. When motion becomes reduced, the balls MUST
  stop at once and stay where they are. *Amended
  2026-12-15 (Session 2026-12-15): it said "fetched only when it is on and the browser can draw
  it, and kept for offline use". Amended again 2026-12-15 (Session 2026-12-15): it said the change to
  the moving one, and back, took "the duration of FR-020, or be instant when motion is reduced".*
  *Amended 2026-12-16: what it needs is loaded after the shell is ready wherever the browser can draw
  it and forced colors are off, the switch on or off and motion reduced or not, to draw the still
  wallpaper (FR-032). Off or reduced, it moves nothing. It is still never loaded without WebGPU or an
  adapter, or under forced colors, and it still doesn't delay the first paint or first interaction.*
- **FR-043**: With forced colors active the wallpaper, still or moving, MUST NOT be drawn (005
  FR-047). The moving wallpaper MUST NOT be reachable by keyboard or announced by a screen reader.
- **FR-044**: Over any position of the balls, in every preset, the text and controls of the menu
  bar, dock, windows and home screen MUST keep the contrast of FR-013, measured against the
  brightest part of the balls.
- **FR-045**: The site MUST keep the first ball's place on the screen, its velocity and the drift's
  clock, and a reload or later visit MUST carry on from them: the first paint shows the glows at the
  kept place, and the moving balls go on from there. The kept place applies to the still wallpaper
  and under reduced motion too. With none kept, or one that can't be read, FR-032's places apply.
- **FR-046**: The wallpaper MUST NOT fade. The moving balls replace the still glows in one frame, and
  the glows replace them in one frame, on entering the page and on switching. FR-042's easing to a
  halt stays, as movement, and FR-020's theme change is unchanged.
  *Amended 2026-12-16: turning the movement off or on swaps nothing: the same drawing stops or goes
  on. The drawing replaces the CSS glows in one frame once, when it is first ready, and the CSS
  glows come back in one frame where it can't go on (FR-040, FR-043).*

**Accessibility preferences**

- **FR-050**: Accessibility MUST offer Motion with "Follow system", the default, and "Always
  reduce". Always reduce MUST give the whole site, the shells, every app and this feature, the
  behavior 005 FR-046 sets for a system that asks for reduced motion. When the system asks for it,
  the control MUST read "Reduced by your system" and MUST NOT let the visitor allow more motion.
- **FR-051**: Accessibility MUST offer Transparency with "Follow system", the default, and
  "Solid". Solid MUST give the dock, menus and every glass surface the solid look 005 FR-068 sets
  for reduced transparency.
- **FR-052**: Accessibility MUST offer Text size with "Default", "Larger" and "Largest", which
  scale the text of the shells and every app to 100%, 115% and 130%. Everything MUST keep its
  function and fit, with nothing overlapping or cut off, at each size, and 005 FR-048's 200% zoom
  MUST still hold at Largest. `/cv` keeps the browser's own text size.
- **FR-053**: Each preference MUST apply at once and be kept and applied before the first paint, as
  FR-016 sets.

**Data and keeping**

- **FR-060**: Data MUST list, in plain words, what the site keeps on this device: the visitor's
  files with their count and size, the Playground's saved code and options, and the settings,
  each saying "nothing saved" when it is empty, and MUST say that none of it leaves the device. It MUST also list the kept layout
  (FR-078), saying "nothing saved" when there is none. *Amended 2026-12-15 (Session 2026-12-15): the
  layout was added.*
  *Amended 2026-12-16 (Session 2026-12-16): Data lists the visitor's files and the Playground's saved
  code and options, and no row for the settings or the kept layout; the line that none of it leaves
  the device and the two resets stay.*
- **FR-061**: Data MUST offer Reset my files, which MUST do exactly what Files' Reset my files
  does (010 FR-026), with the same confirmation, and which MUST leave the settings alone.
- **FR-062**: Data MUST offer Reset settings. After the visitor confirms, in a dialog that says
  what returns, every setting MUST return to its default: Graphite, the moving wallpaper on,
  motion and transparency following the system, text size Default. It MUST NOT touch the files or
  the Playground's code and options, whose Reset is its own (008 FR-080).
- **FR-063**: When the browser can't keep settings, because site storage is turned off or full or
  a write is refused, every choice MUST still work for the visit and Settings MUST say in site text
  that the settings won't be kept, as Files does for files (010 FR-022). It MUST say so only then.
- **FR-064**: A change to a setting in one tab MUST be seen in every other open tab of the site
  within 2 seconds.
- **FR-065**: The visitor's settings MUST never leave their browser. The site MUST make no request
  that carries them.
- **FR-066**: A stored setting the site doesn't recognize, or can't read, MUST be ignored and its
  default used, with no error shown.

**Using Settings**

- **FR-070**: Every action in Settings MUST be possible with the keyboard alone on desktop: moving
  between sections, choosing a preset with the arrow keys, setting every switch and choice, and
  both resets and their confirmations, with focus visible throughout and returning where it was
  after a confirmation closes.
- **FR-071**: A screen reader MUST be told each control's name, role and state, each preset's name
  and whether it is selected, and the reason a control can't be changed (FR-039, FR-040, FR-050).
- **FR-072**: On mobile, every action MUST be reachable with single taps, with targets of at least
  44 by 44 CSS pixels.
- **FR-073**: Settings MUST read without horizontal page scrolling from 320 CSS px wide and at 200%
  text zoom, and MUST conform to WCAG 2.2 Level AA in every state, in both shells, in every preset
  and at every text size, with the moving wallpaper on and off.
  *Amended 2026-12-16: at every text size, on every screen from 320 CSS px wide, in portrait and
  landscape, on the phone and desktop shells, no word of the shell's or an app's own text MUST break
  across lines and no text MUST be clipped or overlap: the dock, the home screen, the menu bar, the
  title bars, Settings and the apps. The CV's prose, code and the Terminal's output wrap as before.*
- **FR-074**: Everything in Settings MUST work offline after one complete online visit, the moving
  wallpaper included wherever the browser can draw it.

**Reopening**

- **FR-075**: The site MUST keep, for each window, its app or document, position, size, minimized and
  maximized state and whether it shows its specs, with the stacking order and the focused window, and
  on a phone the open app. A reload or later visit MUST restore them. There is no setting for this.
  App contents (Terminal output, scroll positions, chosen section or folder, unsaved text) are not
  kept.
  *Clarified 2026-12-16: an app that loads or mounts after the restore MUST NOT take focus, or be
  raised, when its window isn't the focused one.*
- **FR-076**: With nothing kept, the first load is as before, with the CV open; with every window
  closed when the visitor left, the desktop is empty. Windows MUST be fitted to a smaller screen. A
  window of a deleted file is left out, or, if the files aren't ready at restore, opens and follows
  010's handling of a deleted file. A layout kept in the other shell follows the shell switch of 005:
  a phone opens the front window's app if it has a phone version, and the desktop places the phone's
  app in its default position. A phone reload with an app open MUST reuse its history entry, so Back
  goes home. A link to an app opens on top of the restored windows. Restoring plays no animation.
- **FR-077**: The default layout MUST NOT show before the restored one. It is held back only when a
  layout is kept, and MUST show after a delay through CSS alone if the shell's script never runs.
- **FR-078**: The layout and the balls' place MUST be kept in the browser only, apart from the
  settings, written when the page is hidden or left. A damaged or unreadable record, or blocked
  storage, gives the first load of FR-076 with no error shown. With two tabs, the last one wins.
- **FR-079**: Data MUST NOT list the kept layout, and offers no reset of its own; closing windows
  empties it. *Amended 2026-12-16 (Session 2026-12-16): it said "Data MUST list the kept layout".*

**Amendments to earlier specs**

- **FR-080**: This feature MUST amend 005-os-shell, recording each change with this feature named,
  as Constitution XI sets: the assumption "No window, position or scroll position is remembered
  between visits", so the visitor's settings of this feature are kept too; the assumption "Theme
  and wallpaper: one theme and one wallpaper", so there are five presets and a still or moving
  wallpaper chosen in Settings; FR-003, so Settings is among the apps in the dock and on the home
  screen; FR-046 and FR-068, so a visitor "asks" for reduced motion or transparency by the system
  or by Settings (FR-050, FR-051); and the out-of-scope line "Themes, wallpapers and
  preferences", which this feature brings into scope.
- **FR-081**: This feature MUST amend 006-terminal's assumption "What is remembered between
  visits", recording the change with this feature named, so the visitor's settings are kept between
  visits beside their files.
- **FR-082**: This feature MUST amend 005-os-shell's assumption "No window, position or scroll
  position is remembered between visits", so the open windows and apps are kept too, and
  `docs/vision.md`'s "What the site remembers"; and, recording each change with this feature named,
  010-files-app's FR-053, its User Story 4 scenario 5 and its Session 2026-12-10 question, so the
  Playground's windows come back on a reload, and 007-requirement-inspector's FR-004 and its edge
  case on reloading, so a window kept showing its specs comes back showing them (added 2026-12-16).
- **FR-083**: This feature MUST amend 005-os-shell's FR-068 to the liquid glass of
  `design/dock-glass/`. Where the browser can't bend any content behind an element but can draw the
  moving wallpaper, the dock MUST bend the wallpaper behind it, moving or held still, drawn with the
  wallpaper's own drawing. While a window is behind the dock there, that bending MUST NOT be drawn,
  so the window is never painted over; the dock shows the glass without it.

### Key Entities

- **Preset**: a named dark theme of the site: Graphite, Ocean, Ember, Forest or Violet. It holds
  the colours of the wallpaper's two glows and the shared accent colours, and nothing else.
- **Setting**: one choice of the visitor's: the preset, the moving wallpaper, motion,
  transparency or text size, with a default. Kept on the device until reset.
- **Ball**: one of the two soft glowing discs of the moving wallpaper, with a position, a speed and
  the colour of one of the preset's glows. The pair is mirrored about the centre of the screen.
- **Keep-out zone**: the soft area around the centre of the screen that the balls' centres stay
  out of.

## Shell Scope *(mandatory)*

| Shell | Supported | Instead |
|-------|-----------|---------|
| Desktop (macOS-style) | Yes | - |
| Mobile (iOS-style) | Yes | Settings opens full screen as a grouped list; the pointer's push is a finger's (FR-034); there is no menu bar entry (FR-002). |

Themes, text size, motion and transparency apply in both shells and in every app. The moving
wallpaper is drawn in both shells and paused on phones while a full-screen app covers it (FR-041).

**CV path**: Unchanged. The CV stays one click (desktop) or one tap (mobile) from first load, and
`/cv` remains a plain server-rendered page that no setting changes (FR-018). Settings adds an icon
to the dock and the home screen and nothing in front of the CV; its window loads only when it is
opened (FR-001), and the moving wallpaper starts only after the shell is ready (FR-042).

## Offline Behavior *(mandatory)*

- **Works offline**: Fully, after one complete online visit.
- **Available offline**: everything: choosing a preset, the moving wallpaper where the browser can
  draw it, the accessibility preferences, the list of what the site remembers and both resets
  (FR-074).
- **Needs the network**: only the first visit, and following the repository link in About, which
  leaves the site.
- **Offline state shown**: none is needed inside Settings. The repository link offline gets the
  browser's own offline page in a new tab, as every outside link of the site does.

## Design *(mandatory)*

**UI change**: design artifacts live in `specs/012-settings/design/`:

- [ ] ASCII wireframe of every new screen or state, per shell: each section of Settings; the
  picker with a preset selected; the Moving wallpaper switch on, off and unavailable (reduced
  motion, no graphics) with its reason; Motion reduced by the system; the storage notice (FR-063);
  the Reset my files and Reset settings confirmations; the menu bar's site menu with "Settings…";
  and Settings' icon in the dock and on the home screen
- [ ] PNG exports of the approved Penpot mockup, per shell (or of the interim local mockup, under
  the constitution's interim provision), with the picker's thumbnails for all five presets and the
  shells in each preset
- [ ] Penpot file link (not needed for an interim local mockup until the provision ends)
- [ ] `review.md` sign-off by the project owner, naming the mockup version and date

The moving wallpaper's motion and the theme change's animation are judged by watching them run,
which a mockup can't show, so the design gate includes the owner's review of a running prototype of
both (the motion tokens are previewed the same way, Constitution IV).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From first load, a visitor reaches Settings in one click (desktop) or one tap
  (mobile), and the CV stays one click or tap away with Settings added.
- **SC-002**: A visitor who has never seen the site changes the theme in under 15 seconds, with no
  instructions beyond the labels.
- **SC-003**: In 100% of check runs, every preset passes FR-013's contrast pairs in both shells and
  every app, over every ball position (FR-044), and a preset that does not fails the build.
- **SC-004**: In 100% of check runs, sampled during a theme change, every changed colour lies
  between its old and new value, with none outside, and ends at exactly the new one after 600 ms,
  give or take 100 ms; with reduced motion it ends in one frame.
- **SC-005**: In 100% of sampled frames over one minute with the pointer pushing both balls, the
  two balls' offsets from the centre sum to zero within 1 CSS pixel, both stay on screen and at
  least a tenth of the shorter side from the centre, and neither exceeds a quarter of the shorter
  side per second.
- **SC-006**: With reduced motion, no ball moves in 100% of check runs.
- **SC-007**: A visitor's settings survive a reload and a later visit in 100% of check runs, with
  the first paint in the chosen preset, text size and transparency in 100%, and are gone after
  Reset settings in 100%.
- **SC-008**: With the moving wallpaper on by default, the site keeps a Lighthouse score of 90 or
  more in every category on both profiles, and it does not change when the shell is first shown or
  when the CV can be opened.
- **SC-009**: In a browser that can't draw it, the still wallpaper shows in 100% of check runs,
  with no error shown.
- **SC-010**: No request the site makes carries the visitor's settings (FR-065).
- **SC-011**: Both shells keep no automated WCAG 2.2 Level AA violation in every preset and at every
  text size, with Settings open, and every action in Settings can be done with the keyboard alone,
  with touch alone and with a screen reader.
- **SC-012**: After one online visit, every action in Settings works with the network off.
- **SC-013**: Reset settings returns all five settings to their defaults, and leaves the visitor's
  files and the Playground's code, in 100% of check runs.

## Assumptions

- **Presets' hues**: the five presets' exact colours are set in the design and tuned until each
  passes FR-013. The names and the order are fixed here; Graphite keeps today's indigo and teal.
- **Drawing the wallpaper**: how the balls are drawn and how the theme change is animated are for
  the plan. The owner's preference, recorded with its reasons in the design document, is a shader
  library of good repute, with the still wallpaper where the browser can't run it, and the plan
  writes the reasons for any new dependency (Constitution X).
- **The still wallpaper's glows move slightly**: today they sit near, but not exactly opposite
  each other, so FR-032 moves them a few percent of the screen, which the design shows.
- **The numbers**: the speed ceiling of FR-033, the keep-out zone of FR-035 and the text sizes of
  FR-052 are limits, not targets. The plan tunes the physics inside them by running a prototype.
- **Theme and the system's colour scheme**: the site stays dark whatever colour scheme the system
  asks for, as now.
- **No search**: Spotlight is a later feature; when it ships it may find Settings and its sections.
- **Shortcut**: the design may give "Settings…" a key, within 005's rules for shortcuts.
- **Reset**: Files' Reset my files (010 FR-026) is the one reset of the files; Data offers it
  too, as 010 allows. The Playground's Reset stays its own (008 FR-080).
- **The Terminal and the Playground**: they take the preset's accents like every app, and their
  own options stay in their apps. Settings adds no setting to either.
- **The vision**: this feature's pull request updates `docs/vision.md`: the Settings row and the
  "What the site remembers" paragraph, which says the feature that adds settings amends 005 and 006.
- **Not in the first version**: export of files, dock options, contrast beyond the system's,
  per-app font sizes, an analytics opt-out, and installing the site as an app, which the vision
  keeps for after the public release and a control in Settings.
