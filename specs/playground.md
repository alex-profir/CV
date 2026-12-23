# The TypeScript Playground
prefix: PLAY
code: packages/web/src/apps/playground, packages/web/test/playground, packages/web/scripts/runner-scripts.ts, packages/web/scripts/cv-types.ts, tools/site-check/src/parts/playground.ts, tools/site-check/test/playground.test.ts

An app for writing TypeScript in the browser, with its errors, types and compiled output live beside
the code, and for running it apart from the site. It has examples, some using the CV as typed data,
and shares code as a link.

**Shells**: desktop. The mobile shell shows a "best on desktop" screen instead, which offers to
share or copy the link, because a code editor on a phone keyboard is a poor experience.

**Offline**: everything works after the Playground has been opened once online. That first open needs
the network to download TypeScript, which is too large to store on every visit to the site, and so
does a later open when the browser couldn't keep it. Requests the visitor's own code makes to other
sites need the network too.

## The app

### PLAY-001 An app in both shells
The Playground MUST be an app of the OS shell (SHELL-003) that declares support for both shells: on
desktop it is the editor this spec describes, and on mobile it is the "best on desktop" screen
(PLAY-058). The dock and the home screen MUST show it after the CV app and the Terminal, so the CV
app stays first and the CV path is unchanged. Its name and icon MUST be the ones the approved design
sets.

### PLAY-002 Never opens by itself
The Playground MUST NOT open by itself. On first load the desktop shell MUST still show only the CV
window open (SHELL-005), and the mobile shell the home screen. The exceptions are a shared link
(PLAY-053), which the visitor followed to reach the Playground, and a Playground window the site
brings back after a reload or on a later visit (SETTINGS-075).

### PLAY-003 A window with its own menu
On desktop the Playground MUST open in a window that behaves as every app's window does (SHELL-012,
SHELL-016 to SHELL-030 and SHELL-061 to SHELL-065), with its own menu in the menu bar holding Run,
Stop, Share, Examples, the settings and Reset (PLAY-080). On mobile it MUST open full screen as
every app does (SHELL-032 to SHELL-035).

### PLAY-004 Focus when it opens
Opening the Playground while TypeScript is downloading MUST move focus to the window's title, so a
screen reader announces it (SHELL-040). Once the editor is usable, focus MUST move to the editor if
it is still in the Playground's window, and a screen reader MUST announce the Playground's name and
the editor's name, as SHELL-040 allows an app made for typing to do.

### PLAY-005 Show specs and back
The Playground MUST have "Show specs" and a way back, as every app does (INSPECT-001 to
INSPECT-004), on desktop and on its mobile screen. Going back MUST show the Playground as it was:
the same code, cursor, selection, scroll position, open pane, settings and logs. A run MUST go on
while the spec view shows.

### PLAY-006 (removed)

## Loading TypeScript

### PLAY-007 Download on the first open
When the Playground opens on desktop and TypeScript isn't stored in the browser, it MUST download it
and say in its window that TypeScript is downloading, with how much has arrived out of the total, as
text and as a progress indicator. The editor MUST NOT be usable until the download finishes and MUST
be usable as soon as it does. The rest of the site MUST keep working meanwhile. On a 10 Mbit/s
connection, the editor MUST be usable within 15 seconds of this first open. Closing the window
during the download MUST NOT leave a broken copy: the next open goes on with the download or starts
it again.

### PLAY-008 TypeScript kept in the browser
Once downloaded, TypeScript MUST be kept in the browser, so every later open, in the same visit or a
later one, online or offline, makes the editor usable with no download, within 2 seconds.

### PLAY-009 No download before it opens
TypeScript MUST be downloaded only when the Playground first opens on desktop: never on the site's
first load, never as part of the stored copy every visit makes (SHELL-052), never in the mobile
shell, and never for the CV. The site root's first load MUST show the shell and the CV as soon as it
does without the Playground.

### PLAY-010 Everything from the site itself
The Playground MUST load everything it uses from the site itself, including TypeScript and its type
definitions, and MUST make no request to any other site (SHELL-054). The only requests to other
sites are those the visitor's own code makes when it runs (PLAY-041).

### PLAY-011 Offline before the download
When the download can't start or stops part way, such as with no network, the Playground MUST say in
site text that TypeScript has to be downloaded once with a connection, how large the download is,
and offer Retry. It MUST start the download again by itself when the network returns, and MUST never
use a part-downloaded copy. The window MUST never be blank or broken.

### PLAY-012 The TypeScript version shown
The Playground MUST show the version of TypeScript it runs, in the place the approved design sets,
read from TypeScript itself and never typed by hand. It runs one version, the one the site ships
with.

### PLAY-013 A site update with new TypeScript
When a new version of the site ships a different TypeScript, a stored copy MUST keep working,
offline too, until a complete new copy is stored on a later online visit (PAGE-039 to PAGE-041). A
new version MUST NOT interrupt an open Playground, and the version shown MUST always be the one
running.

### PLAY-014 When TypeScript can't be kept
When the browser can't keep TypeScript, such as in a private window or with storage turned off or
full, the Playground MUST still work online, downloading it again when needed, and MUST say in site
text that it couldn't keep TypeScript for offline use.

## Editing

### PLAY-015 Editing as in VS Code
The editor MUST hold one piece of TypeScript code and work as VS Code does, as the official
TypeScript Playground's editor does. It MUST offer at least: line numbers and syntax colors; undo
and redo; indenting; commenting out lines; matching, closing and surrounding with brackets and
quotes; folding; several cursors and selections; moving, copying and deleting lines; expanding and
shrinking a selection; finding and replacing text; going to a line and to a named part of the code;
highlighting the other uses of the name under the cursor; and formatting the code or a selection as
TypeScript formats it.

### PLAY-016 Errors marked while typing
The editor MUST mark every error and warning TypeScript reports for the code with the current
options, at its place in the code, with its message on hover and at the cursor. The marks MUST
update within 1 second of the visitor pausing their typing, for code up to 300 lines, in 95% of
attempts. While checking takes longer, the Playground MUST show that it is still checking rather
than show earlier results as current.

### PLAY-017 A name's type on hover
Pointing at a name, or asking with the keyboard with the cursor on it, MUST show its type and any
documentation it has, as TypeScript describes it. For code up to 300 lines, it MUST show within 500
ms of asking, in 95% of attempts.

### PLAY-018 Suggestions and parameter hints
While the visitor types, and when they ask with the keyboard, the editor MUST suggest completions,
each with its name and type, chosen with the keyboard or a pointer. Inside a call it MUST show the
function's parameters and which one the cursor is on. For code up to 300 lines, the list of
suggestions MUST show within 500 ms of asking, in 95% of attempts.

### PLAY-019 Code and options kept
The first time the Playground opens in a browser, the editor MUST hold the starting example
(PLAY-028) with the default options. After that, the visitor's code and compiler options, and each
file's unsaved text from its own window (FILES-053), MUST be kept in the browser, on their device,
as they change, so closing the window, reloading the page or a later visit opens them as they were
left. They MUST be kept only in this browser and sent nowhere. The run, the logs and the open pane
MUST NOT be kept between visits. When the browser can't keep them, such as in a private window or
with storage turned off or full, they MUST be kept while the page stays open, and the Playground
MUST say so in site text. An option kept from an older version of the site that the Playground no
longer offers MUST be left out, and the Playground MUST say so.

### PLAY-080 Reset to the starting example
The Playground's menu MUST hold Reset. After the visitor confirms, it MUST end any run, put the
starting example and the default options back, and stop keeping the visitor's code and options; in a
file's window it MUST instead put only the default options back and leave the file's text as it is
(FILES-056). Until the visitor edits again, undo MUST bring their code back.

### PLAY-081 Definitions, uses and renaming
The editor MUST let the visitor go to where a name is defined, look at its definition in place
without leaving where they are, list every use of it, and rename it everywhere in the code at once,
as TypeScript works them out.

### PLAY-082 Quick fixes and refactorings
Where TypeScript offers quick fixes or refactorings, such as declaring a missing property, adding a
missing `await`, or moving code into a function, the editor MUST show that they are there at the
line and offer them from the keyboard and a pointer. Choosing one MUST change the code as TypeScript
sets, and undo MUST take it back. A fix that would add a package import MUST NOT be offered
(PLAY-042).

### PLAY-083 VS Code's default keys
The editor's commands MUST use VS Code's default keys for the visitor's system, with `Cmd` on a Mac
where VS Code uses it, such as `Ctrl+Space` for suggestions, F12 to go to a definition, `Shift+F12`
for every use, F2 to rename, `Ctrl+.` for quick fixes, F8 and `Shift+F8` for the next and previous
error, `Ctrl+/` to comment out lines, `Ctrl+F` and `Ctrl+H` to find and replace, `Ctrl+G` to go to a
line, `Ctrl+D` to add the next match to the selection, `Alt+Up` and `Alt+Down` to move lines, F1 for
the command palette, `Ctrl+M` to make Tab move focus, and `Alt+F1` for the editor's accessibility
help, except as PLAY-084 sets. Run MUST be `Ctrl+Enter`, as in the official Playground. These keys
work only while focus is in the editor (SHELL-029).

### PLAY-084 Keys left to the shell
The editor MUST NOT take over a key the shell's shortcuts use (SHELL-025 to SHELL-029), so the menu
bar, the dock and the other windows are always one shortcut away (SHELL-030), nor a key the current
main desktop browsers or screen readers reserve. A command whose VS Code key is taken MUST get
another key, shown in the command palette and the keyboard list (PLAY-085). Format Document MUST
keep VS Code's key, `Shift+Alt+F`, which the shell leaves free (SHELL-063, SHELL-065).

### PLAY-085 Command palette and key list
A command palette MUST list the commands the editor offers it, each with its key, and run the one
the visitor picks. The Playground's menu MUST show each of its commands with its key (SHELL-029),
and MUST open a list of every key of the Playground and its editor, those of commands the palette
leaves out included, saying where one differs from VS Code and why (PLAY-084).

### PLAY-086 (removed)

### PLAY-087 (removed)

## Panes

### PLAY-020 Four panes beside the editor
Beside the editor, as the approved design sets, the Playground MUST offer four panes: JavaScript,
Declarations, Errors and Logs. The visitor MUST be able to switch between them, and the Errors and
Logs panes MUST show their count of entries in their names.

### PLAY-021 JavaScript and Declarations panes
The JavaScript and Declarations panes MUST show the JavaScript and the type declarations TypeScript
produces for the code with the current options, updated whenever the errors are (PLAY-016). They
MUST be read-only, with syntax colors, and their text MUST be selectable and copyable.

### PLAY-022 The Errors pane
The Errors pane MUST list every error and warning of PLAY-016, each with its line, column, message
and TypeScript's error number. Activating one MUST move the editor's cursor to it. With none, it
MUST say in site text that there are no errors.

### PLAY-023 Why a pane is empty
When TypeScript produces no JavaScript or no declarations for the code, such as when an option says
not to when there are errors, the pane MUST say why in site text instead of showing nothing.

## Settings

### PLAY-024 Compiler options panel
A settings panel MUST change the compiler options: at least the language version the JavaScript
targets, strict mode and each check it turns on, and the other checks and output options the
approved design lists, each with its name and a short description. Options that need more than one
file, a package or a file system MUST NOT be offered.

### PLAY-025 Options apply at once
A change of option MUST apply at once to the marks, the Errors pane and the JavaScript and
Declarations panes, with no reload. The defaults MUST be the ones the approved design sets, with
strict mode on, and a control MUST put every option back to its default.

### PLAY-026 Options shared and kept
The compiler options MUST travel in shared links (PLAY-052) and be kept as the code is (PLAY-019).

## Examples

### PLAY-027 Choosing an example
An Examples control MUST list every example, grouped by topic, each with a title and a short
description. Choosing one MUST replace the code with it and set any option it needs, say so, and
undo MUST bring the previous code back.

### PLAY-028 The examples offered
The examples MUST include at least: a starting example that says what the Playground is and how to
run code; basic types; narrowing; generics; a timer and a promise, showing a run that stays going
while timers are pending; an endless loop, showing the stuck popup; and at least three that work
with the CV data (PLAY-029).

### PLAY-029 The CV as typed data
Any code in the Playground MUST be able to use the CV document through a name the approved design
sets, with no import. Its value MUST be the CV document as read from the CV content source when the
site is built, as every app reads it, and its type MUST follow the CV document's rules
(CONTENT-026), so types on hover, suggestions and errors work on it. A CV fact MUST NOT be typed by
hand into an example: a change to the CV document MUST show in the CV examples at the next build
with no edit to the Playground.

### PLAY-030 Every example checks and runs
With the default options and the current CV document, every example MUST show no errors, and every
example but the endless loop and any that shows an interval MUST run to its end with no uncaught
error.

### PLAY-089 An example in three actions
From the Playground just opened, running an example MUST take at most three actions: Examples, an
example, Run.

### PLAY-031 Example text without CV facts
The examples' titles, descriptions and comments MUST be site text, in English, set by the approved
design, holding no CV fact (SHELL-043). CV facts reach the examples only through the CV data
(PLAY-029). The content check MUST pass over the Playground with no exception added for it.

## Running

### PLAY-032 Run and its shortcut
A Run control, and a shortcut that follows SHELL-029, MUST run the JavaScript of the current code
and show the Logs pane, emptied of any earlier output. Run while a run is going MUST end that run
first.

### PLAY-033 Code with errors still runs
Errors MUST NOT stop the code from running: Run MUST run the JavaScript TypeScript produces, and the
logs MUST first say how many errors the code has. When TypeScript produces no JavaScript (PLAY-023),
the logs MUST say that nothing ran, and why.

### PLAY-034 Console output in the logs
The logs MUST show every call to `console.log`, `console.info`, `console.warn`, `console.error` and
`console.debug` with its level, told apart by more than color. Any other console method MUST show
its output as a log line, and `console.clear` MUST empty the logs. Values MUST be shown readably:
strings, numbers, `null` and `undefined`, arrays, objects, nested values, maps, sets, dates and
errors, with circular parts marked, functions and classes by name, and very deep or long values
shortened with a note.

### PLAY-035 Uncaught errors in the logs
An error thrown and not caught, and a promise rejected and never handled, MUST show in the logs with
the error's name, its message and the line in the visitor's code it came from. The run MUST go on
while work is left, as JavaScript does, and its end MUST say how many errors weren't caught.

### PLAY-036 Run state and how it ended
While a run is going, the Playground MUST show that it is: running, and while timers or intervals
are pending, how many are left. The run MUST end when nothing is left to do, even if a promise never
settles, and the Playground MUST then show how it ended (finished, stopped, or with errors) and how
long it took.

### PLAY-037 Timers and promises of any length
Code MUST be able to use timers, intervals and promises of any length. Waiting on them MUST never
end a run, and MUST never count towards the stuck popup (PLAY-048).

### PLAY-038 Stop ends a run
A Stop control MUST end a run at any time, including while the code blocks, within 1 second. It MUST
cancel every pending timer, keep the code and the logs, and the logs MUST say that the run was
stopped.

### PLAY-039 Code runs apart from the site
The code MUST run apart from the site. It MUST have no access to the site's stored data or cookies,
to the page, the shell, other apps or windows, the visitor's files or settings, or the page's
address. It MUST NOT be able to open windows, navigate, or show anything anywhere but the logs, and
nothing it stores MUST outlast its run.

### PLAY-040 The site keeps responding
Whatever the code does, such as blocking, looping, using memory or printing, the shell, every other
window, and the Playground's editor and Stop control MUST keep responding, unless the browser ends
the page itself (PLAY-045). They MUST respond to a click or a key within 100 ms while the code
blocks, loops or prints as fast as it can.

### PLAY-041 Requests carry nothing of the site
Running code MUST be able to make requests to any site it names, as code in a browser can, and
nothing more of the site: its requests MUST carry none of the site's stored data or cookies. The
Playground MUST make `fetch`, `XMLHttpRequest` and `EventSource` send no cookies or other
credentials, whatever the code asks, so this holds in every browser even if the site sets cookies
later. WebSocket can't be limited this way and relies on the sandbox alone. A pending request MUST
count as work left to do (PLAY-036) and never as blocking (PLAY-048). With no network, or when the
other site refuses, a request MUST fail as it would in any JavaScript, and the code can log the
error.

### PLAY-042 No package imports
Code MUST NOT be able to import packages. An `import` of a package or a `require` MUST be marked as
an error saying packages can't be imported here, and running it MUST log the same and fetch nothing.

### PLAY-043 Alert, prompt and confirm
`alert` MUST write its message to the logs, marked as an alert, and the code MUST go on. `prompt`
and `confirm` MUST write to the logs that they aren't available in the Playground, and MUST return
as if the visitor had cancelled, with `null` and `false`.

### PLAY-044 Limits on the logs
The logs MUST keep at most the latest 1,000 entries and say how many earlier entries were dropped.
An entry longer than 10,000 characters MUST be cut, with a note. Code that prints as fast as it can
MUST NOT make the site or the editor stop responding (PLAY-040).

### PLAY-045 Out of memory or a crash
When a run runs out of memory or stops unexpectedly and the page lives on, the run MUST end, and the
logs MUST say what happened. The site MUST keep working, and the next run MUST work. When the
browser ends the page itself, because of the run's memory or anything else the site can't control,
the page MAY crash: the Playground isn't required to prevent or catch that.

### PLAY-046 Closing the window ends the run
Closing the Playground's window, reloading the page or leaving the site MUST end any run. Nothing of
a run MUST go on after its window is closed. Minimizing the window MUST NOT end a run.

### PLAY-047 Printed output is only text
Everything the code prints MUST show as text: nothing it prints can add markup, links, styles or
controls to the site.

## The stuck popup

### PLAY-048 Popup after blocking for 5 seconds
When a run has blocked for 5 seconds without a pause, a popup inside the Playground's window MUST
say in site text that the code may be stuck in a loop, and offer Stop and Keep waiting. The popup
MUST show between 5 and 6 seconds after the code starts blocking, unless PLAY-050 makes it wait.
Waiting on timers or promises MUST never count as blocking, but a chain of promises that never
pauses MUST, as a loop does.

### PLAY-049 Keep waiting asks again
Keep waiting MUST close the popup, and if the run is still blocked 5 seconds later the popup MUST
ask again. Stop MUST end the run as PLAY-038 does. If the code pauses or the run ends while the
popup shows, it MUST close by itself, and screen readers MUST be told.

### PLAY-050 The popup stays in its window
The popup MUST be inside the Playground's window and MUST never cover the shell, any other window or
the CV. The rest of the site MUST stay usable while it shows. It MUST NOT bring the window to the
front or take focus from another window. While the window is minimized or shows its specs
(PLAY-005), a popup that comes due MUST wait until the Playground shows again.

### PLAY-051 The popup's focus and keys
The popup MUST be announced as a dialog named for what it says. When it appears while focus is in
the Playground's window, focus MUST move to its Stop control. Escape MUST keep waiting, and closing
the popup MUST return focus where it was. The shell's shortcuts MUST keep working while it shows
(SHELL-025 to SHELL-030).

## Sharing

### PLAY-052 Share copies a link
A Share control MUST make a link to the site that carries the code and every compiler option changed
from the defaults, copy it, and say so in site text, announced to screen readers. Where the device
offers its own way of sharing, it MUST be offered too. When the link can't be copied, it MUST show
in a field, selected, to copy by hand.

### PLAY-053 Opening a shared link
Opening a shared link at a desktop width MUST open the desktop shell with the CV window as on first
load (SHELL-005), or with the windows the site kept (SETTINGS-076), and the Playground in front,
focused, holding the shared code and options, with a note in site text that the code came from a
link. It MUST NOT run the code: only the visitor's Run does. Once opened, the shared code MUST be
kept as any code is (PLAY-019), and the page's address MUST no longer carry it, so a reload shows
the code with the visitor's edits.

### PLAY-054 Shared code only in the link
Everything a shared link opens MUST be in the link itself: sharing MUST send nothing to any server,
and a shared link MUST open offline as PLAY-011 and PLAY-008 allow. When TypeScript isn't stored
yet, the Playground MUST keep the shared code and open it once the download finishes.

### PLAY-055 Code too long for a link
A shared link MUST NOT be longer than 8,000 characters. When the code and options don't fit, Share
MUST say in site text that the code is too long to share as a link, and offer to copy the code
itself instead. It MUST never make a link that would be cut.

### PLAY-056 A broken shared link
When a shared link's code can't be read, such as when it was cut off, altered or garbled, the
Playground MUST open with the starting example and say in site text that the shared code couldn't be
read. It MUST run nothing, and MUST never show part of the code as if it were complete. An option
the Playground doesn't know MUST be left out, and the Playground MUST say so.

### PLAY-057 A shared link replaces kept code
When a shared link opens while the Playground holds the visitor's code, from this visit or an
earlier one, the shared code MUST replace it, the Playground MUST say so, and undo MUST bring the
visitor's code back.

## Phones

### PLAY-058 The "best on desktop" screen
In the mobile shell, the Playground MUST show a "best on desktop" screen instead of the editor: site
text that says what the Playground is and that a code editor works best on a desktop with a
keyboard, with Share link, which opens the device's own sharing where it has one and copies the link
where it doesn't, saying so, and Copy link. It MUST NOT show an editor, download TypeScript or run
code.

### PLAY-059 The link a phone passes on
The link the "best on desktop" screen shares MUST open the Playground at a desktop width. When the
screen was opened from a shared link, it MUST be that link, unchanged. When the Playground holds the
visitor's code, such as after the shell switched from desktop, it MUST carry that code as Share does
(PLAY-052, PLAY-055). Otherwise it MUST open the Playground as its dock item does: with the code the
recipient's browser keeps, or the starting example when it keeps none.

### PLAY-060 A shared link on a phone
Opening a shared link at a phone width MUST open the mobile shell with the Playground's "best on
desktop" screen full screen, saying in site text that the link holds code to open on a desktop. It
MUST NOT show the shared code, run anything or download TypeScript.

### PLAY-061 Switching shells loses nothing
When the shell switches (SHELL-002) while the Playground is open, nothing MUST be lost: the code,
the options, the open pane and the logs MUST be kept, a run MUST go on, and switching back MUST show
the Playground as it was.

## Keyboard and screen readers

### PLAY-062 Everything by keyboard
Every action of the Playground MUST be possible with the keyboard alone: editing, reading errors and
types, choosing suggestions, switching panes, the settings, the examples, Run, Stop, Share, the
popup and Show specs, with focus always visible (SHELL-024). Tab in the editor indents, so VS Code's
key for making Tab move focus (PLAY-083) MUST let it move focus out of the editor, and the editor's
description MUST say which key, so focus is never trapped (SHELL-030). The shell's shortcuts MUST
also work from inside the editor (PLAY-084).

### PLAY-063 The editor for screen readers
The editor MUST be named for screen readers, and its code MUST be readable line by line. A screen
reader MUST be able to hear the errors on the current line, move to the next and previous error with
a key, hear the type under the cursor (PLAY-017), and hear each suggestion as the visitor moves
through them (PLAY-018).

### PLAY-064 Panes and logs announced
The panes MUST be tabs, each named. A change in the count of errors MUST be told to screen readers
when the visitor pauses typing, not at every key. New log entries MUST be told without moving focus,
at most once a second when the code prints a lot, summed up.

### PLAY-065 The download announced
The download's start, its progress at sensible steps, its end and its failure MUST be told to screen
readers without moving focus, except as PLAY-004 sets.

### PLAY-066 The run announced
A run's start, its count of pending timers when it changes, and its end MUST be told to screen
readers without moving focus, and without a message for every timer that fires when many do.

### PLAY-067 Minimum target size
Every control of the Playground MUST have a target of at least 24 by 24 CSS px (SHELL-037).

## Look, motion and accessibility

### PLAY-068 Its own look, from tokens
The Playground's look MUST be the site's own and MUST match the approved mockup for each shell,
including the editor's syntax colors. It MUST NOT copy the look of the official TypeScript
Playground. Every design value MUST come from tokens, and motion values from the motion token
source. The token check MUST pass over the Playground with no exception added for it.

### PLAY-069 Reduced motion
When the visitor asks for reduced motion, the download progress, the running state, the popup and
switching panes MUST change with no movement, spinning or scaling.

### PLAY-070 Forced colors
With forced colors active, every error mark, log level, cursor, selection, focus indicator, control
and the popup MUST stay visible and distinguishable, and MUST NOT rely on color, a background color
or a background image alone.

### PLAY-071 WCAG 2.2 AA in every state
The Playground MUST conform to WCAG 2.2 Level AA in every state: downloading, the offline state, the
editor with errors, a type shown, suggestions open, a definition shown in place, a rename under way,
quick fixes open, the command palette, the list of keys, each pane, the settings, the examples, a
run with timers pending, the popup, the share message, the too-long and broken-link messages, and
the "best on desktop" screen. It MUST keep all content and function at 200% browser zoom and
text-only zoom, at 400% zoom on a window 1280 px wide, and with text spacing overridden as WCAG 2.2
success criterion 1.4.12 describes.

### PLAY-072 Only code scrolls sideways
At every window size the shell allows, the Playground MUST read without horizontal scrolling,
rearranging its editor and panes as the approved design sets. Only lines of code, in the editor and
the JavaScript and Declarations panes, MAY scroll sideways.

## Offline

### PLAY-073 Works offline after one open
After one complete open of the Playground online, every part of it MUST work with no network as it
does online: opening, editing, types, errors, every pane, the settings, every example including the
CV data, running, the popup and sharing, in the site's fonts (SHELL-052).

## Traceability and checks

### PLAY-074 Requirement IDs on elements
Every element that implements a requirement in this spec MUST carry `data-req`, listing the ID of
every requirement it implements, such as `data-req="PLAY-032"`, and the requirement traceability
check MUST pass.

### PLAY-075 The Playground check
A Playground check MUST build the site and, at a desktop width, open the Playground, wait for the
download and confirm: the version shown; errors, types and suggestions; going to a definition, every
use, renaming, a quick fix, formatting and the command palette, each with its VS Code key, and the
keys of PLAY-084 left to the shell; the panes and an option change; every example against PLAY-030,
with the CV examples' output matching the CV document; a run with logs, a timer count and its end;
an interval running until Stop; Stop ending a blocking loop; the popup after 5 seconds of blocking
and asking again after Keep waiting, inside the window only; no popup for a 60-second timer;
`alert`, `prompt` and `confirm`; the sandbox of PLAY-039; a request from the code to another site
carrying nothing of the site; the output limits of PLAY-044; the code and options kept across a
reload, and Reset; a shared link opening without running; broken and too-long links; and Show specs
keeping the Playground's state. At a phone width, it MUST confirm the "best on desktop" screen, from
its icon and from a shared link. It MUST read what it expects from the built site, the CV document
and TypeScript, not from a hand-written copy.

### PLAY-076 Accessibility and other-site checks
The accessibility check (PAGE-050, SHELL-056) MUST cover every state PLAY-071 lists. The other-site
check MUST cover the download, a run of code that makes no request, sharing and the "best on
desktop" screen, and MUST confirm the Playground makes no request to another site of its own
(PLAY-010).

### PLAY-077 The keyboard check
The keyboard check (SHELL-057) MUST, at a desktop width and with the keyboard alone, open the
Playground from the dock, type, move to an error and read it, read a type, choose a suggestion, go
to a definition and back, rename, apply a quick fix, open the command palette, reach the menu bar
with the shell's shortcut from inside the editor, leave the editor, switch panes, change an option,
choose an example, run, handle the popup with Keep waiting and then Stop, share and close the
window, confirming a visible focus indicator and where focus lands at each step.

### PLAY-078 The offline check
The offline check (SHELL-059) MUST open the Playground with no network before it was ever opened and
confirm the offline state of PLAY-011, then with the network back confirm the download, then with no
network again confirm PLAY-073 at a desktop width.

### PLAY-079 One command, same result
The checks of this spec MUST run in the same one command and on the same pull requests as the CV
page's and the OS shell's, give the same result locally and on the pull request, and name the state,
the width and, for examples, the example in every failure.

### PLAY-088 Time limit for the site check
With the Playground's checks in it, `npm run site-check` MUST exit 0 within 1,020 s on the owner's
machine. The same limit holds for TERM-042 and INSPECT-034.
