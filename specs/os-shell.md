# The OS shell
prefix: SHELL
code: packages/os-core, packages/web/src/os, packages/web/src/shells, packages/web/src/apps/cv, packages/web/src/shell-text.ts, packages/web/test/shell

The frame every app runs in. On desktop it is a menu bar, a dock and windows that open, move, resize
and close; on phones, a home screen whose apps open full screen. The CV app is one click or tap from
first load and shows the same CV as `/cv`.

**Shells**: desktop and mobile. This area is both of them: the space available picks the one a
visitor sees.

**Offline**: both shells, the CV app with its full content and About this site work after one online
visit to the site root or `/cv`, with no offline banner. A first visit needs the network and shows
the browser's own message without it. Links to other sites need the network too. With scripting
turned off, offline is not promised.

## Choosing a shell

### SHELL-001 Shell chosen by available space
The site root MUST show the OS shell. It MUST show the desktop shell when the browser window is at
least as wide and as tall as the minimum the approved design sets, and the mobile shell otherwise.
The choice MUST depend only on the space available, not on the device, the browser or its name.

### SHELL-002 Switching shell keeps apps open
When the browser window crosses that minimum, by resizing, rotating or zooming, the site MUST switch
shell without reloading and without closing apps. The focused app MUST stay in front: as the focused
window on desktop, or full screen on mobile. With no app open, the desktop MUST become the home
screen, and the other way round. Back on desktop in the same visit, a minimized window MUST stay
minimized, unless its app is the one in front, and a maximized one MUST stay maximized.

### SHELL-003 One app list for both shells
Both shells MUST read the same list of apps, and each app's own declaration of the shells it
supports. The dock and the home screen MUST each show exactly the apps that declare support for that
shell, in the order the approved design sets, and no placeholder for an app that doesn't exist yet.
The CV app declares both shells. Settings is among the apps, after Files, in both shells
(SETTINGS-001).

## The CV app

### SHELL-004 The CV one click away
From first load, the CV app MUST be at most one click away on desktop and one tap away on mobile,
with nothing in front of the shell: no splash screen, boot sequence, onboarding, sign-in, banner or
modal.

### SHELL-005 What first load shows
On first load, the desktop shell MUST show the CV app already open, in a focused window in front,
with the menu bar, the desktop area and the dock visible around it, so the CV is zero clicks away.
Keyboard focus MUST stay at the start of the page and MUST NOT be moved into the window on first
load. The mobile shell MUST open on the home screen, as a full-screen app would hide the shell. A
shared link (PLAY-053) is the one exception, with the Playground in front of the CV window and
focused. With a layout kept from before, a reload or a later visit MUST bring back the open windows
and apps instead, as SETTINGS-075 to SETTINGS-079 set; with nothing kept, it MUST start at first
load.

### SHELL-006 The same CV as `/cv`
The CV app MUST show the same CV as `/cv`: it MUST meet PAGE-001 to PAGE-013 (sections, fields,
order, wording, dates and links) inside its window and its full-screen view. Every word of CV text
in it MUST come from the CV document, and the content check MUST pass over the shell and the CV app
with no exception added for them.

### SHELL-007 A link to `/cv`
The CV app MUST hold a link to `/cv` whose text makes clear it opens the CV as a page, for printing
and sharing. It MUST behave as a normal link.

### SHELL-008 No sideways scrolling in the CV
Inside its window or full-screen view, the CV MUST read without horizontal scrolling at every window
and screen size the shell allows, and a long word or URL MUST wrap within its column (as PAGE-022
requires of `/cv`).

### SHELL-009 The CV's heading outline
The CV app MUST keep the heading structure `/cv` has (PAGE-023 and PAGE-024): the owner's name, then
one heading per shown section, with entries below their section and no skipped levels.

### SHELL-072 Quick to reach on a phone
Under Lighthouse's mobile profile, with its simulated slow connection, the CV app's icon MUST be
visible within 2.5 seconds of the request. With the CPU slowed as that profile slows it, the CV
app's content MUST appear within 1 second of the click or tap.

## Desktop: menu bar, desktop and dock

### SHELL-010 Menu bar and dock stay visible
The desktop shell MUST show a menu bar along the top, a desktop area with the wallpaper, and a dock.
The menu bar and the dock MUST stay visible, in front of every window, and MUST NOT be covered by
one. No window may go under the menu bar (SHELL-021). A window moved or resized under the dock MUST
pass behind it, and the dock MUST stay usable over it.

### SHELL-011 Dock items and open marks
The dock MUST show one item per app (SHELL-003), with its icon. Each item's name MUST be shown when
the item is hovered or focused, and MUST be its accessible name. On a touchscreen, names MUST be
available without hover, through the means the approved design sets. An open app's item MUST carry
an open mark that doesn't rely on color alone and is announced by screen readers.

### SHELL-012 One window per app or file
Activating a closed app's dock item MUST open the app in a new window, in front and focused.
Activating an open app's dock item MUST bring its window to the front and focus it. Each app MUST
have at most one window of its own: activating an item again, or several times quickly, MUST NOT
open a second. An app that opens files in windows of their own, as the Playground does (FILES-050),
MUST also have at most one window per open file beside its own, and its dock item MUST bring its own
window forward, or open it.

### SHELL-013 What the menu bar shows
The menu bar MUST show a site menu, then the focused window's name and that window's menus. With no
window focused, because none is open or every open window is minimized, it MUST show the site menu
and the desktop's own name. The site menu MUST hold About this site, a link to `/cv`, and a link to
the site's repository.

### SHELL-014 The Window menu
The menu bar MUST hold a Window menu that lists every open window, including minimized ones, marks
the focused one and the minimized ones, and brings the chosen window to the front, focused,
restoring it if it is minimized (SHELL-064). The focused window's menu MUST hold a command that
closes it.

### SHELL-015 Opening and closing menus
A menu MUST open when its title is activated, and MUST close when an item is chosen, when Escape is
pressed, when the visitor clicks or taps outside it, or when focus leaves it. Only one menu MUST be
open at a time. When Escape closes a menu, focus MUST return to the menu's title in the menu bar.

## Desktop: windows

### SHELL-016 Title bar and window controls
Every window MUST have a title bar that shows its app's name and holds a close control, a minimize
control (SHELL-063) and a maximize control (SHELL-065), with the app's content below. The close
control's accessible name MUST name the window, such as "Close CV".

### SHELL-017 One focused window, in front
At most one window MUST be focused at a time. The focused window MUST be in front of every other
window, and MUST be distinguishable from the others by more than color. Clicking or tapping anywhere
in a window MUST bring it to the front and focus it.

### SHELL-018 Where a new window opens
A new window MUST open fully inside the desktop area, at the position and size the approved design
sets, never larger than the desktop area. A window opened while others are open MUST NOT open with
its title bar on top of another window's title bar. Opening About this site MUST NOT cover the title
bar of an open CV window, where the desktop area leaves room.

### SHELL-019 Dragging by the title bar
Dragging a window's title bar with a mouse, a pen or touch MUST move the window. It MUST follow the
pointer and stay where it is released. A drag that starts on the close, minimize or maximize control
MUST NOT move the window, and releasing away from the control MUST NOT activate it.

### SHELL-020 Moving without dragging
Every move possible by dragging MUST also be possible with single pointer actions and no dragging
(WCAG 2.2 success criterion 2.5.7), and with the keyboard (SHELL-027).

### SHELL-021 How far a window can move
A window MUST be able to move past the left, right and bottom edges of the browser window, and under
the dock (SHELL-010). Its title bar MUST stay below the menu bar and above the dock: a move MUST
stop when the title bar reaches the top or the bottom of the desktop area. At least the part of the
title bar the design sets MUST stay on screen, across the desktop area's width, so the window can
always be grabbed again: a sideways move MUST stop there. When the desktop area shrinks, every
window MUST move back so its title bar is placed as this requirement sets, and a window larger than
the area MUST be fitted to it.

### SHELL-022 Content scrolls inside its window
A window's content MUST scroll inside the window when it is taller than the window. Scrolling over a
window MUST scroll its content, and the desktop itself MUST NOT scroll. Windows MUST also be
resizable, and able to be minimized and maximized, as SHELL-061 to SHELL-065 set.

### SHELL-023 Closing a window
Closing a window MUST remove it and its app's open mark in the dock. Focus MUST move to the window
now in front, or, when no window is left, to the dock item of the app that was closed, or to the
site menu's title for About this site.

## Desktop: keyboard

### SHELL-024 The whole desktop by keyboard
Every action of the desktop shell MUST be possible with the keyboard alone: using the menu bar and
its menus, using the dock, and opening, focusing, switching, moving, resizing, minimizing,
maximizing, restoring and closing windows. Focus MUST always be visible, with an indicator of at
least 3:1 contrast against its surroundings, and MUST NOT be hidden behind a window, the menu bar or
the dock, or outside the browser window (SHELL-067). From first load, a keyboard user MUST reach the
open CV window with at most 3 key presses.

### SHELL-025 Shortcuts to the main areas
From anywhere in the desktop shell, a keyboard user MUST be able to move focus to the menu bar, to
the dock and to the next open window, each with one shortcut, without passing through every element
of every window.

### SHELL-026 Next window shortcut
A shortcut MUST move focus to the next open window and bring it to the front, going through every
open window that isn't minimized in turn. The Window menu MUST do the same for every open window,
minimized or not (SHELL-014).

### SHELL-027 Moving a window by keyboard
A keyboard user MUST be able to move the focused window: they start a move from the window's menu or
with a shortcut, move it with the arrow keys in steps the design sets, then confirm with Enter or
cancel with Escape. Cancelling MUST return the window to where it started. Moves MUST stop at the
edges as SHELL-021 sets.

### SHELL-028 Closing a window by keyboard
A shortcut MUST close the focused window. The close control MUST also be reachable with Tab and
usable with Enter and Space. Escape MUST NOT close a window.

### SHELL-029 Rules for shortcuts
Every shortcut MUST either use a modifier key or work only while focus is on the element it acts on
(WCAG 2.2 success criterion 2.1.4). No shortcut may take over one the current main desktop browsers
or screen readers reserve. Every shortcut MUST be shown next to its command in the menus and listed
in About this site.

### SHELL-030 No focus traps
Focus MUST NOT be trapped in any window or menu: from any element, the keyboard MUST reach the menu
bar, every open window and the dock. Focus order inside a window MUST follow its reading order. When
focus moves to an element inside a window that isn't focused, that window MUST come to the front and
become focused.

## Desktop: resizing, minimizing and maximizing

### SHELL-061 Resizing by edge or corner
Dragging any edge or corner of a window that isn't maximized, with a mouse, a pen or touch, MUST
resize the window from that edge or corner. A window MUST NOT become smaller than the minimum size
the approved design sets, nor larger than the desktop area. A dragged edge MUST stop at the menu bar
and at the edge of the browser window, and a bottom edge MAY pass behind the dock (SHELL-010). The
title bar MUST stay as SHELL-021 sets. Its content MUST reflow to the new size (SHELL-008).

### SHELL-062 Resizing without dragging
Every resize possible by dragging MUST also be possible with single pointer actions and no dragging
(WCAG 2.2 success criterion 2.5.7), and with the keyboard: the user starts a resize from the
window's menu or with a shortcut, changes the size with the arrow keys in steps the design sets,
then confirms with Enter or cancels with Escape. Cancelling MUST return the window to the size it
had. The end of a resize MUST be announced (SHELL-041).

### SHELL-063 Minimizing a window
The minimize control's accessible name MUST name the window, such as "Minimize CV". The window's
menu MUST hold a minimize command, with no shortcut. Minimizing MUST hide the window without closing
its app: the app keeps its open mark in the dock, screen readers are told its window is minimized,
and the Window menu lists it as minimized. Focus MUST move to the window now in front or, when no
window is left visible, to the dock item of the app that was minimized, or to the site menu's title
for About this site.

### SHELL-064 Restoring a minimized window
Activating a minimized app's dock item, choosing its window in the Window menu, or, for About this
site, choosing it again from the site menu MUST restore the window at the position and size it had,
in front and focused.

### SHELL-065 Maximizing and restoring back
The maximize control's accessible name MUST name the window, such as "Maximize CV". The window's
menu MUST hold a maximize command, with no shortcut. Maximizing MUST make the window fill the
desktop area, with the menu bar and the dock still visible (SHELL-010). While the window is
maximized, the control and the command MUST restore it to the position and size it had before, and
their names MUST say so, such as "Restore CV". A maximized window MUST NOT be moved or resized until
it is restored, and MUST keep filling the desktop area when that area changes size.

### SHELL-067 Hidden focus moves its window
When focus moves to an element inside a window that the dock covers, or that is outside the browser
window, the window MUST move by the least distance that shows the whole element and its focus
indicator inside the desktop area, or the element's start when it is larger than that area. The move
MUST keep the window's size, MUST place its title bar as SHELL-021 sets, and MUST NOT be animated
when the visitor asks for reduced motion (SHELL-046). Otherwise the window MUST stay where the
visitor put it: pointer moves, scrolling, and focus moving to an element already in view MUST NOT
move it. Focus moved by a click or a tap MUST NOT move it either.

## Desktop: the dock's glass and window animations

### SHELL-068 The dock's liquid glass
The dock MUST be drawn as liquid glass, as the design in `design/settings/dock-glass/` sets: what is
behind it shows clearly, lightly blurred, dimmed and with its color lifted, bent strongly along the
edges as a thick lens does, with a slight color fringe there and a soft rim that blends into its
surroundings. Browsers that can bend what is behind an element MUST bend everything behind the dock,
windows included. Other browsers that can draw the moving wallpaper MUST bend the wallpaper behind
the dock, but never over a window (SETTINGS-083). The rest MUST show the same glass without the
bending, and nothing else about the dock may change between them. Whatever is behind the dock, a
window's content included (SHELL-010), every dock item's name MUST keep a contrast of at least
4.5:1, and its icon and open mark at least 3:1. When the visitor asks for reduced transparency, by
the system or by Settings' "Solid" (SETTINGS-051), the dock MUST be solid. The glass is the site's
own drawing (SHELL-044). The menu bar, the menus and the mobile shell keep their look.

### SHELL-069 Minimize and restore animation
Minimizing a window MUST animate it shrinking from its box into its app's dock item, passing behind
the dock (SHELL-010), and restoring it MUST animate it growing back out of that item to its position
and size. About this site, which has no dock item, MUST shrink into and grow out of the site menu's
title. Each animation MUST last no longer than the design sets.

### SHELL-070 Maximize animation
Maximizing a window MUST animate it growing from its position and size to fill the desktop area, and
restoring it MUST animate it back. A change of the desktop area's size while a window is maximized
MUST NOT animate.

### SHELL-071 Animations never hold things up
The animations of SHELL-069 and SHELL-070 MUST NOT hold anything up: focus MUST move, and screen
readers MUST be told, as SHELL-063 to SHELL-065 set, when the action starts, and the visitor MUST be
able to act at once. Acting on the window during its animation, or starting another animation of it,
MUST end the running animation at once at its end state, then act. None of them plays on first load,
on a shell switch, or when a window is restored by the shell rather than by the visitor.

## Mobile: home screen and full-screen apps

### SHELL-031 Icons on the home screen
The mobile shell MUST show a home screen with one icon per app (SHELL-003), each with its name shown
below it, and a way to open About this site. The home screen MUST read without horizontal scrolling
at every width from 320 px up to the desktop minimum, in portrait and in landscape.

### SHELL-032 Apps open full screen
Tapping an app's icon MUST open the app full screen, over the home screen, with a header that shows
the app's name and a visible control that returns to the home screen.

### SHELL-033 One tap back home
Returning home MUST take one tap on that control. Any swipe or other path-based gesture the design
adds MUST NOT be the only way to do it (WCAG 2.2 success criterion 2.5.1).

### SHELL-034 Returning to an app's place
When the visitor returns home, focus MUST land on the icon of the app they left. Opening an app
again in the same visit MUST show it where they left it, at the same scroll position. No scroll
position is kept between visits.

### SHELL-035 Home screen out of reach
While an app is open full screen, the home screen behind it MUST NOT be reachable by keyboard or
screen reader.

### SHELL-036 The phone shell by keyboard
Every action of the mobile shell MUST be possible with an external keyboard, with visible focus, and
with the main phone screen readers' own gestures. From first load, the CV app MUST open with at most
3 key presses.

### SHELL-037 Minimum target size
Every control in both shells MUST have a target of at least 24 by 24 CSS px (WCAG 2.2 success
criterion 2.5.8), or larger where the approved design sets it.

## About this site

### SHELL-038 About this site in both shells
Both shells MUST offer About this site. It MUST say what the site is, and MUST hold a link to the
site's repository, a link to `/cv`, and, on desktop, the list of keyboard shortcuts (SHELL-029). On
desktop it MUST open from the site menu as a window that behaves as an app's window does (SHELL-016
to SHELL-030) and appears in the Window menu, without an item in the dock. On mobile it MUST open
full screen as an app does (SHELL-032 to SHELL-035). Its text MUST be site text, and any CV fact in
it, such as the owner's name, MUST come from the CV document.

## Screen readers and structure

### SHELL-039 Names for screen readers
The page MUST declare English. The menu bar, the desktop area, the dock and the home screen MUST
each be named for screen readers. Every window MUST be named by its app's name, and screen readers
MUST be told which window is focused.

### SHELL-040 Focus on opening an app
Opening a window or a full-screen app MUST move focus into it, to its title or first heading, so a
screen reader announces it. The CV window open on first load is the one exception (SHELL-005). An
app whose own spec says so, such as one made for typing, MAY instead move focus to an input inside
it, as long as a screen reader still announces the app's name with it. Closing it MUST move focus as
SHELL-023 and SHELL-034 set.

### SHELL-041 Announcing changes without focus
A change that doesn't move focus, such as the end of a keyboard move, MUST be announced to screen
readers.

### SHELL-042 The page title
The page title MUST name the site (SHELL-066), and the focused app when there is one.

### SHELL-043 English site text without CV facts
Text in the shell that isn't CV content, such as the names of menus and commands, MUST be in
English, MUST be set by the approved design, and MUST NOT contain a CV fact (as PAGE-006 requires of
`/cv`). The site's name is CV content, not site text (SHELL-066).

### SHELL-066 The site named after its owner
Wherever the shell shows the site's name, including the desktop's own name in the menu bar
(SHELL-013), the page title (SHELL-042) and About this site (SHELL-038), it MUST be the owner's
name, read from the CV document. When the CV document has no name, the shell MUST show instead the
site heading the design sets, as `/cv` does (PAGE-023).

## Look, motion and accessibility

### SHELL-044 An original look
The shells' look MUST be the site's own: icons, wallpaper, window controls, menu bar, dock and home
screen are designed for this site and MUST NOT copy or trace Apple's icons, glyphs, wallpapers,
logos or fonts, nor the look of macOS's or iOS's window controls, such as three colored buttons.
Text MUST use the site's fonts (PAGE-045).

### SHELL-045 Matching the mockups and tokens
Both shells MUST match the approved mockup for each shell. Every design value MUST come from tokens,
and motion values from the motion token source. The token check MUST pass over the shells with no
exception added for them.

### SHELL-046 Reduced motion
When the visitor asks for reduced motion, by the system or by Settings' "Always reduce"
(SETTINGS-050), every non-essential animation of the shells, such as windows or apps opening,
closing, minimizing, restoring and maximizing (SHELL-069, SHELL-070), and menus appearing, MUST be
removed or replaced with one that doesn't move or scale. A window being dragged MUST still follow
the pointer.

### SHELL-047 Visible in forced colors
With forced colors active, every shell element MUST stay visible and distinguishable, including
window edges, title bars, controls, the focused window, the dock's open marks, menus and focus
indicators. No shell element may rely on a background image or a background color alone.

### SHELL-048 WCAG 2.2 AA in every state
Both shells MUST conform to WCAG 2.2 Level AA in every state: with no app open, with the CV app
open, with About this site open, with a menu open, and, on desktop, with two windows open, with a
window minimized, with a window maximized, and during a keyboard move and a keyboard resize. They
MUST keep all content and function at 200% browser zoom and text-only zoom, at 400% zoom on a window
1280 px wide, and with text spacing overridden as WCAG 2.2 success criterion 1.4.12 describes.

## Without scripts

### SHELL-049 A short page without scripts
With scripting turned off, the site root MUST still lead to the CV in at most one click or tap. It
MUST show a short page, in the site's design, that says the OS needs JavaScript and links to `/cv`,
with no control that needs a script to work.

## Addresses

### SHELL-050 One address, and the Back button
The site root's address MUST show the shell, and `/cv` MUST stay the plain page that the CV page's
requirements define. Opening, closing, minimizing or maximizing an app MUST NOT change the address,
which stays at the site root. On mobile, the browser's Back button or back gesture, used while an
app is open full screen, MUST return to the home screen as the home control does (SHELL-034). On the
home screen, and on desktop at any time, Back MUST leave the site with one press, as from any page.

### SHELL-051 (removed)

## Offline and updates

### SHELL-052 The shell works offline
After one complete online visit to the site root or to `/cv`, opening the site root with no network
MUST show the shell for the visitor's screen, complete with its icons, wallpaper, styles and fonts.
Every app that doesn't need the network MUST work, including the CV app with its full content.

### SHELL-053 Updates never interrupt a visit
PAGE-039 to PAGE-041 MUST apply to the shell: an online visit after a new version is published gets
the new version, a stored copy is always one complete version, a failing network falls back to the
stored copy, and offline support adds no step or prompt. A new version published while the shell is
open MUST NOT reload it, close an app or interrupt the visitor.

### SHELL-054 No requests to other sites
The shell MUST load everything it uses, including icons and wallpaper, from the site itself, and
MUST make no request to any other site (as PAGE-016 requires).

## Traceability and checks

### SHELL-055 Requirement IDs on shell elements
Every element that implements a requirement in this spec MUST carry `data-req="SHELL-NNN"`, listing
every requirement it implements, and the requirement traceability check MUST pass.

### SHELL-056 Site checks cover both shells
The CV page's checks (PAGE-048 to PAGE-058) MUST cover the site root in both shells. The
accessibility check MUST cover every state SHELL-048 lists, at a phone width and a desktop width,
which are 375 px and 1440 px here and in the checks below. The Lighthouse check MUST score the site
root on both profiles. The other-site check MUST cover the site root with the CV app open.

### SHELL-057 The keyboard check's steps
The keyboard check MUST, at a desktop width and with the keyboard alone, reach the CV window open on
first load, close it, open the CV app again from the dock, open About this site from the menu bar,
switch between the two windows, move one, cancel a move, resize one, cancel a resize, minimize and
restore one, maximize and restore one, and close both, confirming a visible focus indicator and the
focus targets of SHELL-023 and SHELL-063 at each step. At a phone width it MUST open the CV app,
return home, once with the home control and once with the browser's Back, and confirm focus lands on
the CV icon each time.

### SHELL-058 The CV app check
The CV app check MUST open the CV app in each shell and confirm that every shown field the CV
document holds is present, in the same order as on `/cv`. It MUST read the expected fields from the
CV document, not from a hand-written list.

### SHELL-059 The offline check's steps
The offline check MUST visit the site root once online, turn the network off, open the site root at
a phone width and a desktop width, open the CV app, and confirm the shell and the CV app show their
full content and styles, with text in the site's fonts.

### SHELL-060 One command, clear failures
The checks of this spec MUST run in the same one command and on the same pull requests as the CV
page's, give the same result locally and on the pull request, and name the shell, the state and the
width in every failure. The whole check, with every later feature's parts, MUST stay within the
latest feature's budget, the 1,020 s of PLAY-088, on the owner's machine with no internet
connection.
