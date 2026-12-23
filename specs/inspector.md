# The requirement inspector
prefix: INSPECT
code: packages/web/src/inspector, packages/web/scripts/requirements, packages/web/test/inspector, packages/web/test/requirement-data, tools/site-check/src/parts/inspector.ts, tools/site-check/test/inspector.test.ts

"Show specs", in every app and in About this site, turns the app into a list of the requirements its
interface carries, each with its text, its place in the spec and the tests that cover it. It lets a
visitor see how the site was built, and never puts anything in front of the CV.

**Shells**: desktop and mobile. On desktop, "Show specs" is at the top of every app's window and in
its menu. On mobile, it is in every full-screen app's header. The spec view takes the place of the
app in the same window or view, and About this site has the shell's own.

**Offline**: every spec view works after one complete online visit (INSPECT-026). Following a link
to a spec, a test or the repository needs the network, as the repository is on another site, and
each spec view says so while there is none (INSPECT-027).

## Showing an app's specs

### INSPECT-001 Show specs in every app
Every app MUST have a "Show specs" control at the top of its window on desktop and of its
full-screen view on mobile, in the place the approved design sets, visible whenever the app shows.
Its accessible name MUST name the app, such as "Show specs for CV". On desktop, the app's menu
(SHELL-013) MUST also hold a "Show specs" command.

One click or tap on "Show specs" MUST show the spec view, and one more MUST bring the app back. A
test that covers one of the app's requirements MUST be at most 2 actions away from any open app:
"Show specs", then the test's link.

### INSPECT-002 The window turns into specs
Activating "Show specs" MUST turn the content of that app's window or full-screen view into the
app's spec view (INSPECT-006). The window MUST keep its position, size, title bar and controls, and
the full-screen view its header and home control. The window's title, the header and the page title
(SHELL-042) MUST say that the app's specs are shown, such as "CV · Specs". Nothing outside that
window or view MUST change.

### INSPECT-003 Back restores the app
The spec view MUST hold, at its top, a control that returns to the app, named for it, such as "Back
to CV". On desktop, the app's menu MUST hold the same command in place of "Show specs". Going back
MUST show the app exactly as it was: the same scroll position and the same state, such as the
Terminal's output, history, half-typed command and vim view. On mobile, the browser's Back MUST go
from the spec view to the home screen, as it does from the app (SHELL-050).

### INSPECT-004 Each app keeps its own view
Each app's view MUST be its own: showing or leaving one app's specs MUST NOT change any other app.
An app MUST keep showing its specs while it stays open in the visit, including when its window is
moved, resized, minimized, maximized or restored, when it is brought to the front, such as from the
dock or with `open cv` in the Terminal, when the visitor goes home on mobile, and when the shell
switches (SHELL-002). An app MUST open showing the app, except a desktop window that the site
restores (SETTINGS-075), which shows its specs if it did when the visitor left; the inspector MUST
store nothing of its own.

### INSPECT-005 Never in front of the CV
The inspector MUST NOT put anything in front of the CV: the CV app MUST open on first load showing
the CV (SHELL-005), "Show specs" MUST NOT cover any of an app's content, and nothing of the
inspector MUST appear by itself, such as a hint, tour, badge, banner or tooltip.

### INSPECT-035 Fast to show and leave
With the CPU slowed as Lighthouse's mobile profile slows it, a spec view MUST show within 300 ms of
activating "Show specs", and the app MUST be back within 100 ms of going back.

## The spec view

### INSPECT-006 Every requirement the app carries
An app's spec view MUST list every requirement that any element of that app carries in a `data-req`
attribute, whether or not the element is shown at that moment, such as Terminal output not produced
yet, and no other requirement. Requirements MUST be grouped by spec, in the order of the specs' file
names, and each group MUST show the spec's name and, when the spec has planned requirements, how
many. Inside a group, requirements MUST be in ID order, each listed once. Each group MUST also say
in site text how many of the spec's active requirements the view doesn't list, such as "12 more
requirements in this spec aren't shown here", with a link to the spec, and MUST say nothing of the
kind when it lists them all. That count MUST leave out removed and planned requirements.

### INSPECT-007 ID, text, spec link and tests
Each requirement in a spec view MUST show its ID, such as `INSPECT-011`, the first paragraph of its
text in full as its spec states it, a link to the requirement in its spec, and the tests that
reference it, each with its name and a link to its place in the repository. The text MUST be
readable as text: code, links and references to other requirements in it are shown as such, and
links behave as normal links.

### INSPECT-008 Only tests that count
The tests listed for a requirement MUST be exactly the tests the traceability check (TRACE-010 to
TRACE-012) counts as covering it: no skipped, disabled or placeholder test. When none does, as can
be with a planned requirement, the spec view MUST say so in site text.

### INSPECT-009 What's this?
Every spec view MUST offer "What's this?": a short text, the same in every spec view, that says what
the spec view is, why the site has it, and how features, specs, requirements, the interface and
tests tie together, with a link to the site's repository. It MUST be site text, and MUST hold no CV
fact (SHELL-043).

### INSPECT-010 Links to the built version
Each spec link and test link MUST lead to the line in the repository where the requirement's heading
or the test is, in the version of the repository the site was built from, so the text the spec view
shows is the text the link shows. A spec group's link MUST lead to the top of the spec, in the same
version. When the site is built from a copy with uncommitted changes, the links MUST lead to the
last commit that copy sits on, and every spec view MUST say in site text that the build includes
uncommitted changes, so its links may not match. A build from a commit with no uncommitted changes
MUST NOT say it.

## The shell's specs

### INSPECT-011 The shell's specs in About
About this site (SHELL-038) MUST have "Show specs" and "Back to About this site" as apps do
(INSPECT-001 to INSPECT-004). Its spec view MUST list the shell's own requirements: every
requirement carried by an element outside every app's content, including the menu bar and its menus,
the desktop, the dock, the windows' frames and controls, the home screen, the full-screen views'
headers, About this site, and the inspector's own controls.

### INSPECT-012 Every carried requirement is somewhere
Every requirement carried in a `data-req` attribute anywhere in the shell or its apps MUST appear in
at least one spec view: its app's or the shell's.

## Requirement data

### INSPECT-013 Read from the repository when built
Everything a spec view shows MUST be read from the repository when the site is built: every spec and
its name, every requirement, its text and whether it is planned, every test that references it, and
which requirements each app and the shell carry, read as the traceability check reads them. Nothing
in it may be typed by hand: a requirement or a test added, changed or removed MUST show at the next
build with no edit to the inspector.

### INSPECT-014 Only public data
The requirement data MUST hold only what the repository makes public: spec names, requirement IDs
and text, which requirements are planned, test names, file paths and line numbers, the version the
site was built from, and whether that copy had uncommitted changes.

### INSPECT-015 No delay to first load
The inspector MUST NOT delay the shell or the CV: the site root's first load MUST show the shell and
the CV as soon as it does without the inspector, and the requirement data MUST NOT be needed before a
visitor shows a spec view.

## Keyboard and screen readers

### INSPECT-016 Everything by keyboard
Every action of the inspector MUST be possible with the keyboard alone: reaching "Show specs",
showing the spec view, reading it, opening "What's this?", following every link and going back, with
focus always visible as SHELL-024 sets and never trapped (SHELL-030). While the Terminal shows its
specs, its command line's keys MUST do nothing, and the shell's shortcuts (SHELL-025 to SHELL-029)
MUST keep working.

### INSPECT-017 Where focus lands
Showing a spec view MUST move focus to its heading, so a screen reader announces it as that app's
specs. Going back MUST return focus to the app's "Show specs" control.

### INSPECT-018 Headings and lists
A spec view MUST have one heading that names it, a heading one level below for each spec, and each
spec's requirements as a list. Each requirement's tests MUST be a list. The spec view MUST keep the
heading levels of the window or view it is in, with no skipped levels.

### INSPECT-019 Touch, keyboard and gestures on phones
On mobile, every action of the inspector MUST be possible with touch, with an external keyboard and
with the main phone screen readers' own gestures. Every control and link of the inspector MUST have
a target of at least 24 by 24 CSS px (SHELL-037).

## Look, motion and accessibility

### INSPECT-020 Reflow, wrapping and scrolling
The spec view MUST read without horizontal scrolling at every window and screen size the shell
allows, and a long ID, name or link MUST wrap within its column (SHELL-008). It MUST scroll inside
its window or view when taller than it (SHELL-022).

### INSPECT-021 The site's own look
The inspector's look MUST be the site's own and MUST match the approved mockup for each shell. Every
design value MUST come from tokens, and motion values from the motion token source. The token check
MUST pass over the inspector with no exception added for it.

### INSPECT-022 Reduced motion
When the visitor asks for reduced motion, showing and leaving a spec view MUST change the content
with no movement or scaling, such as a turn or a slide.

### INSPECT-023 Forced colors
With forced colors active, every heading, count, link and control of a spec view MUST stay visible
and distinguishable, and MUST NOT rely on a background image or a background color alone.

### INSPECT-024 WCAG 2.2 AA in every state
The inspector MUST conform to WCAG 2.2 Level AA in every state, in both shells: the spec view of the
CV app, of the Terminal and of About this site, with "What's this?" open, and on desktop with one
window showing specs beside another showing its app. It MUST keep all content and function at 200%
browser zoom and text-only zoom, at 400% zoom on a window 1280 px wide, and with text spacing
overridden as WCAG 2.2 success criterion 1.4.12 describes.

## The plain CV page

### INSPECT-025 Not on the plain page
`/cv` MUST stay the plain page its own spec defines (PAGE-014), with no "Show specs" control or spec
view. The CV app inside the shell shows the same CV with its specs.

## Offline

### INSPECT-026 Spec views work offline
After one complete online visit to the site root or to `/cv`, every spec view MUST show with no
network as it does online, in the site's fonts (SHELL-052).

### INSPECT-027 Offline note about links
With no network, a spec view MUST say in site text that its links to the repository need a
connection. Online, it MUST NOT say it.

### INSPECT-028 Nothing from other sites
The inspector MUST load everything it uses from the site itself, and MUST make no request to any
other site (SHELL-054). Only following a link leaves the site.

## Traceability and checks

### INSPECT-029 Elements name their requirements
Every element that implements a requirement in this spec MUST carry `data-req`, listing every
requirement it implements, such as `data-req="INSPECT-007 INSPECT-008"`, and the requirement
traceability check MUST pass.

### INSPECT-030 Inspector check
An inspector check MUST build the site and, in each shell, at a phone width and a desktop width,
show the spec view of every app and of About this site. It MUST confirm that each view lists exactly
the requirements its app or the shell carries, that each spec group's count of requirements it
doesn't list is right, that every requirement's text matches its spec and its tests match what the
traceability check finds, that every requirement carried anywhere in the shell or its apps appears
in at least one view, and that going back restores the app's scroll position and state. It MUST read
what it expects from the built site and the repository, not from a hand-written list.

### INSPECT-031 Accessibility and other-site checks
The accessibility check (PAGE-050, SHELL-056) MUST cover every inspector state INSPECT-024 lists.
The other-site check MUST cover showing every spec view.

### INSPECT-032 Keyboard check
The keyboard check (SHELL-057) MUST, at a desktop width and with the keyboard alone, show the CV
app's specs with "Show specs", go back, show them again from the window's menu, open "What's this?",
go back, and do the same for the Terminal and About this site, confirming a visible focus indicator
and where focus lands at each step.

### INSPECT-033 Offline check
The offline check (SHELL-059) MUST also show the spec view of every app and of About this site with
no network, at a phone width and a desktop width, and confirm each matches the online one and says
that its links need a connection.

### INSPECT-034 Same command, time and failure names
The checks of this spec MUST run in the same one command and on the same pull requests as the CV
page's and the shell's (PAGE-049, SHELL-060), give the same result locally and on the pull request,
and name the app, the shell, the width and the requirement in every failure. The whole check, with
every later feature's parts, stays within the latest feature's budget on the owner's machine, now
the Playground's (PLAY-088).
