# The Terminal
prefix: TERM
code: packages/web/src/apps/terminal, packages/web/test/terminal, tools/site-check/src/parts/terminal.ts, tools/site-check/test/terminal.test.ts

An app where visitors explore the CV and the site by typing commands, in a bash-like shell that runs
in the page. It shows the same CV as `/cv`, as commands and as files, tells how the site was built,
and lets visitors make and edit files of their own.

**Shells**: desktop and mobile. On desktop it is a window opened from the dock, with its own menu.
On mobile it opens full screen from the home screen as the pocket terminal, with command keys and
commands that run without typing.

**Offline**: everything works after one online visit to the site root or `/cv`, with the same output
as online and no offline message. Only following a link to another site needs the network, as any
link does.

## The app in both shells

### TERM-001 In the dock after the CV
The Terminal MUST be an app of the OS shell (SHELL-003) that declares support for both shells. The
dock and the home screen MUST show it after the CV app, so the CV app stays first and the CV path is
unchanged.

### TERM-002 Never opens by itself
The Terminal MUST NOT open by itself. On first load the desktop shell MUST still show only the CV
window open (SHELL-005), and the mobile shell the home screen. The one exception is an open Terminal
the site brings back after a reload or on a later visit (SETTINGS-075).

### TERM-003 Window, menu and full screen
On desktop the Terminal MUST open in a window that behaves as every app's window does (SHELL-012,
SHELL-016 to SHELL-030 and SHELL-061 to SHELL-065), with its own menu in the menu bar holding a
command that clears its output (TERM-019). On mobile it MUST open full screen as every app does
(SHELL-032 to SHELL-035).

### TERM-004 Focus starts in the command line
Opening the Terminal MUST move focus to its command line, so the visitor can type at once, and a
screen reader MUST announce the Terminal's name and the command line's name, as SHELL-040 allows an
app made for typing to do.

### TERM-005 Starter commands and no greeting
When it opens, the Terminal MUST show a row of starter command controls that run a few commands,
`help` first (TERM-015), then a prompt, and no greeting text. The controls and the prompt MUST be
site text set by the design (TERM-030).

## Running commands

### TERM-006 Run a command with Enter
The Terminal MUST show a command line after a prompt. Pressing Enter MUST run what was typed: the
command appears in the output after the prompt, exactly as typed, then its output, then a new empty
prompt.

### TERM-007 Capitals and extra spaces ignored
Commands MUST be matched without regard to capitals and to spaces or tabs before, after or between
words. An empty command MUST give a new prompt and no message.

### TERM-008 The commands on offer
The Terminal MUST offer at least these commands, each listed by `help` with a one-line description:

| Command | What it shows or does |
|---------|-----------------------|
| `help` | Every command with its description. `help <command>` shows that command's own help. |
| `about` | The CV's basics: name, label, location and summary. |
| `work` | Every work entry. |
| `projects` | Every project entry. |
| `education` | Every education entry. |
| `skills` | Every skill with its level and keywords. |
| `languages` | Every language with its fluency. |
| `interests` | Every interest with its keywords. |
| `contact` | The email, the basics URL and every profile. |
| `cv` | Opens the CV document's JSON in the vim view: runs `cat cv.json \| jq \| vim -` (TERM-059). |
| `site` | What the site is and how it was built, with a link to the repository. |
| `specs` | The site's specs (TERM-013). |
| `ls [path]` | The folders and files of the working folder or of the path (TERM-043). |
| `cd [path]` | Changes the working folder. `cd` alone returns to the home folder. |
| `cat <path>` | Shows a file. |
| `jq [filter] [path]` | Applies a filter and pretty-prints JSON from the path or from piped input (TERM-056). |
| `vim <path>`, `vim -` | Opens the file, the piped input, or a new file, in the vim view, to read or edit (TERM-058, TERM-079). |
| `pwd` | The working folder's path. |
| `open <name>`, `open <path>` | Opens the CV app (`open cv`), the Playground (`open playground`), About this site (`open about`) or Files (`open files`) in the shell; any other word is a path, opened as TERM-014 sets. |
| `history` | The commands run since the Terminal opened, oldest first. |
| `clear` | Clears the output. |
| `exit` | Closes the Terminal on desktop, or returns to the home screen on mobile. |

The Terminal MUST also offer the standard commands of TERM-068, and every command line follows the
shell language of TERM-067, pipes (TERM-057) included. `whoami` MUST run `about`, `experience` MUST
run `work`, and `?` MUST run `help`. `help` MUST list every command above and every alias with its
description, then every standard command by name in a group of its own, each name a control that
runs `help <name>` (TERM-015), and there MUST be no command `help` doesn't list. `help <command>`
MUST show any command's own help, standard commands included. `exit` MUST act as the window's close
control does on desktop (SHELL-023) and as the home control does on mobile (SHELL-034), focus
included.

### TERM-009 CV output matches the CV page
The output of every CV command other than `cv`, which shows the CV document's JSON (TERM-055,
TERM-059), MUST show the same fields `/cv` shows for that section (PAGE-002), in the CV document's
order, and MUST follow the CV page's rules for them: an absent field is left out with no empty label
(PAGE-004), every character is shown as written (PAGE-007), the location reads as `/cv` writes it
(PAGE-008), dates are written and read as `/cv` writes and reads them (PAGE-009 to PAGE-011), and
the email, URLs and profiles are links whose text makes their purpose clear (PAGE-012 and PAGE-013).

### TERM-010 CV text from the CV document
Every word of CV text the Terminal shows MUST come from the CV document when the site is built.
Changing a CV fact MUST take one edit, in the CV document, and no edit to the Terminal. The content
check MUST pass over the Terminal with no exception added for it.

### TERM-011 Reply for an empty section
A CV command whose section is empty or absent in the CV document MUST say, in site text, that the CV
lists nothing for it, and MUST show no empty list or heading.

### TERM-012 The CV as a file system
Besides the named commands, the Terminal MUST offer a file system that holds the CV and the site as
folders and files, browsed and searched with the shell's commands (TERM-068), as TERM-043 to
TERM-050 and TERM-073 set. It holds the same CV as the named commands, and is never needed to read
it.

### TERM-013 The list of specs
`specs` MUST list every spec the repository holds when the site is built, in file-name order. Each
entry MUST show the spec's name, its count of active requirements and, when it has any, how many are
planned, read as the requirement traceability check reads them, so a removed requirement isn't
counted and a planned one doesn't count as active, and MUST link to the spec in the repository.
Nothing in the list may be typed by hand: a spec added or changed MUST show at the next build with
no edit to the Terminal.

### TERM-014 Open apps, folders and files
`open cv`, `open playground`, `open about` and `open files` MUST open, or bring to the front, the CV
app, the Playground, About this site or Files exactly as the dock or the site menu does on desktop
(SHELL-012, SHELL-064) and as the home screen does on mobile, where the Playground shows its "best
on desktop" screen (PLAY-058); `open files` opens Files at the home folder. `open` with any other
word MUST take it as a path (TERM-045): a folder under the home folder opens in Files at that
folder, a file there opens in its app as FILES-010 to FILES-014 set, a path that doesn't exist gets
TERM-048's reply and the list of names `open` accepts, and any other path gets that list. An app
name wins over a file of the same name: `open about` opens About this site, `open ./about` the file.

### TERM-082 Speed of a command's output
A command's output MUST appear within 100 ms of pressing Enter at a desktop width, and within 300 ms
with the CPU slowed as Lighthouse's mobile profile slows it, for every command including `cv`. A
pipe that carries a very large output, such as `seq 1000000 | wc -l` at about 0.5 s, is outside
this.

## The shell

### TERM-067 A bash-like shell
Every command line MUST be run by the Terminal's own bash-like shell, with bash's meaning for at
least: pipes (TERM-057); `;`, `&&` and `||`; single and double quotes and backslash escapes;
variables, `$VAR`, `${VAR}`, `${VAR:-default}`, `export` and `$?`; globs `*`, `?` and `[...]`;
redirects `>`, `>>`, `2>`, `2>&1` and `<`; `if`, `for`, `while` and `until`; and functions.
Variables and functions last until the Terminal closes (TERM-021). The commands of TERM-008 MUST
behave as commands of that shell: they can be piped, redirected, chained and run in loops. The
`extglob` patterns `@(…)`, `+(…)`, `?(…)` and `*(…)` work; a negated one, `!(…)`, says it isn't
supported, with status 1, and runs nothing of its line, until the shell can match it. A line the
shell can't parse, such as one with an unclosed quote, MUST give bash's syntax error, naming what it
expected, and a new prompt.

### TERM-068 Standard commands and allowed differences
Besides the commands of TERM-008, the shell MUST offer the standard commands a bash user expects, at
least `echo`, `printf`, `grep`, `head`, `tail`, `wc`, `sort`, `uniq`, `cut`, `tr`, `sed`, `awk`,
`find`, `tree`, `cp`, `mv`, `rm`, `mkdir`, `touch`, `tee`, `xargs`, `diff`, `seq`, `date`, `env`,
`which`, `basename`, `dirname`, `true` and `false`. `ls`, `cd`, `cat`, `pwd` and `history` MUST also
take bash's common options for them, such as `ls -la` and `cat -n`, still naming files as TERM-044
and TERM-050 set. Each standard command MUST behave as its GNU version does for the options its own
`--help` lists, and MUST answer `--help`. Six differences from bash and GNU are allowed, and no
other: `tee` refused a write to a protected file may name a reason other than "Permission denied",
with the file still unchanged (TERM-049); `env` may also list variables that weren't exported, while
`export -p` lists only those that were; `jq`'s error messages may be worded otherwise than jq 1.7's,
still starting `jq:`, with a non-zero status (TERM-056); a command line's error output is shown
after its other output, not interleaved with it; `awk` may lack `BEGIN { getline }`, `printf`'s `0`
and `+` flags and two-digit exponents, string comparison of `"10"<"9"`, a reference creating its
element, `CONVFMT`, `+inf` and `+nan`, `print > "/dev/stderr"` and `print | "sort"`, and may print a
number past 2^53 as `9.0072e+15`; and `sed` may lack `H`'s first line break, `s/./&&/2g`, `\U`,
`\u`, `\L`, `\l` and `\E`, and may word a bad script otherwise and shorten its usage. The smaller
differences that `docs/notes/terminal/research.md` lists as kept as built are allowed too. Each goes
once the shell no longer has it. No command may reach the network, run a real program or run code in
another language, so the shell offers no `curl`, `wget`, `ssh`, `python` or the like (TERM-022). The
one exception is the commands of Node in the Terminal, `node`, `ts-node` and `tsnode`, running only
as that area's spec sets (NODE-001 to NODE-003). Where a standard command's name is also a command
of TERM-008, such as `whoami`, TERM-008's meaning wins.

### TERM-069 Limits on a running line
A command line MUST be stopped, with a message in site text that says it ran too long or printed too
much, and a new prompt, once it has run for 5 seconds, run 10,000 of its own commands or printed 1
MB, whichever comes first. The shell's own count may charge a line more than one for a command, and
an inner limit may show the same message sooner, as `docs/notes/terminal/research.md` lists. While a
command line runs, the Terminal's screen, the shell's windows and the rest of the page MUST keep
responding to input. These limits don't apply to a program run by Node in the Terminal, which has
its own (NODE-026, NODE-027).

## The file system

### TERM-043 What the home folder holds
The file system MUST start at a home folder, shown as `~`. The home folder MUST hold a file
`cv.json` (TERM-055), a file `about` (the CV's basics), a file `contact`, a folder `work` with one
file per work entry, a folder `projects` with one file per project, a folder `education` with one
file per education entry, files `skills`, `languages` and `interests`, a file `readme` with what
`site` shows, and a folder `specs` with one file per spec (TERM-013), such as `~/specs/terminal.md`.
A CV section that is empty or absent in the CV document MUST be left out. `ls` MUST list the home
folder in the order the approved design sets, entries in the CV document's order and specs in
file-name order. Folders MUST be told apart from files by more than color, such as a trailing slash.

### TERM-044 How files are named
Every file of a CV entry MUST be named from the entry's identifying field: the organization's name
for work, the project's name, and the institution for education. A spec's file MUST have the name it
has in the repository, such as `terminal.md`. The names of CV entries MUST be in lower case, with
accents removed, letters and digits kept, and every other run of characters becoming one hyphen.
When two entries would get the same name, each MUST get its start year added, and then a number if
they are still the same. The same CV document MUST always give the same names, and no name may be
typed by hand.

### TERM-045 Paths, globs and the root
Every command MUST accept a path relative to the working folder, with `.` and `..`, a path from the
home folder starting with `~/`, or a path from the root starting with `/`, and globs such as
`~/work/*` (TERM-067). The home folder MUST be `/home/guest`, shown as `~`, and the root MUST hold
only `home` and `tmp` and whatever the plan needs for the shell to run. Names of the home folder's
files and folders MUST be matched without regard to capitals.

### TERM-046 Working folder in the prompt
The prompt MUST show the working folder's path, with `~` for the home folder, and `pwd` MUST show
the same path.

### TERM-047 Files show what commands show
`cat` on a CV entry's file MUST show exactly what the matching named command shows for that entry
(TERM-009). `cat about`, `cat contact`, `cat skills`, `cat languages` and `cat interests` MUST show
what `about`, `contact`, `skills`, `languages` and `interests` show, `cat readme` what `site` shows,
a spec's file the entry `specs` shows for it, and `cat cv.json` the JSON as TERM-055 sets.

### TERM-048 Replies for a wrong path
A path that doesn't exist MUST get a reply, in site text, that names the path as typed and says
there is no such file or folder. `cd` on a file MUST say it is a file and suggest `cat`, and `cat`
on a folder MUST say it is a folder and suggest `ls`, each as a command control (TERM-015). `ls` on
a file MUST list that file alone.

### TERM-049 Protected files and folders
Every file and folder built from the CV document and the spec list (TERM-043, TERM-055) MUST be
protected, and so MUST the root and `/home`. A command that would change, move, rename or delete a
protected file or folder, or create something inside a protected folder, such as `rm`, `mv`,
`touch`, `mkdir`, `cp` onto it or a redirect into it, MUST leave it as it was and give bash's
"Permission denied", naming the path as typed (TERM-068 allows another reason for `tee`). `ls -l`
MUST show protected files and folders as read only and owned by someone other than the visitor. The
home folder itself is not protected (TERM-073). A command that also reaches the visitor's own files,
such as `rm -rf ~`, MUST still change or remove those as bash would, and MUST name each protected
path once.

### TERM-050 Listed names are controls
In the output of `ls`, every folder name MUST be a command control that runs `ls` with that folder's
path from the home folder, and every file name one that runs `cat` with its path from the home
folder (TERM-015), so the whole file system can be read without typing.

### TERM-073 The visitor's own files
Outside the protected files and folders (TERM-049), the visitor MUST be able to create, change,
move, copy and delete files and folders as in bash, with any command or redirect, in the home
folder, in folders they made and in `/tmp`. The visitor's files outside `/tmp` MUST be kept between
visits and shared with every app, as FILES-020 and FILES-040 set, and `/tmp` MUST be emptied each
time the Terminal opens and never kept. Together they MUST hold at most 1 MB, past which a write
MUST give bash's "No space left on device" error and leave what was written before, and they MUST
never leave the browser (TERM-021, TERM-022). `ls` of the home folder MUST list the visitor's files
and folders after the built ones, in name order, marked as TERM-043 marks folders, and they MUST be
command controls as TERM-050 sets.

## Help for visitors who don't know terminals

### TERM-015 Run commands by click or tap
Every starter command control (TERM-005), every command name in the output of `help`, every command
offered after an unknown one (TERM-016) or a wrong path (TERM-048), every name in the output of `ls`
(TERM-050) and every key of the pocket terminal (TERM-051) MUST be a control that runs that command
when activated with a click, a tap, Enter or Space. A name in `help`'s group of standard commands
(TERM-008) MUST run `help <name>` instead, as most standard commands need an argument. Running it
MUST behave as if the command had been typed and Enter pressed, including in the output and the
command history, MUST NOT open the on-screen keyboard, and MUST return focus to the command line.
From the Terminal as it opens, every CV section MUST be reachable with at most 2 clicks or taps and
no typing, in both shells.

### TERM-016 Suggestions for an unknown command
A command the Terminal doesn't know MUST get a reply, in site text, that names what was typed, shown
exactly as typed, says it is not a command, and mentions `help`. The reply MUST offer, as controls
(TERM-015), every command of TERM-008 or alias whose name is at most 2 single-letter edits from the
typed word, or at most 1 when the typed word has 3 letters or fewer (a letter added, removed or
changed, or two neighbouring letters swapped), and every command of TERM-008 whose name begins with
the typed word when it is at least 2 letters long, closest first and at most 3. Capitals don't count
as edits. The standard commands of TERM-068 are never offered: a bash user already knows them, and
`sudo` would be offered `sed`. When none qualifies, the reply offers only `help`. The reply MUST
start as bash's does, with the word typed and "command not found".

### TERM-017 Wrong arguments and line length
A command of TERM-008 with an argument it doesn't take, or missing one it needs, MUST get a reply
that says so and shows how to use the command. A standard command (TERM-068) with a wrong option or
argument MUST give the error bash's version of it gives. The command line MUST accept at least 200
characters and MAY stop accepting more after a limit the design sets.

### TERM-018 Typed and printed text stays text
Typed and pasted text MUST be shown exactly as typed, and MUST never be rendered as markup, turned
into a link, or run as anything but a command line of the Terminal's own shell (TERM-067), which
runs no code of the page, the browser or any real program. Output MUST be shown as text, so a file
or command that prints markup shows the markup. Line breaks in pasted text MUST become spaces, and
nothing MUST run until Enter is pressed.

## Output, history and scrolling

### TERM-019 Output kept and scrolled into view
The output MUST keep every command and its output until `clear` or the Terminal's clear command is
used, or the Terminal is closed. The Terminal MUST scroll its output inside its window or
full-screen view, never the page, and after a command runs it MUST show the start of that command's
output, with the command at the top of the view when the output is longer than the view.

### TERM-020 Recall with the arrow keys
In the command line, the Up and Down arrows MUST step through the commands run since the Terminal
opened, newest first, without running them. Down past the newest MUST give back what the visitor had
typed before stepping. With no earlier command, Up MUST change nothing. `history` MUST list the same
commands.

### TERM-021 What closing clears
Closing the Terminal MUST clear its output, its command history, its variables and `/tmp`
(TERM-073), and return its working folder to the home folder. The visitor's other files and folders
MUST stay, kept as FILES-020 sets. Minimizing it, going home on mobile and the shell switching
between desktop and mobile MUST keep all of them, along with what was typed and the scroll position
(SHELL-002, SHELL-034). An open vim view MUST be kept too, with its cursor, folds and search.

### TERM-022 Nothing leaves the browser
Nothing typed in the Terminal MUST leave the visitor's browser. The files the visitor writes MUST be
kept in their browser, on their device, as FILES-020 sets, and nothing else typed MUST be kept after
the visit ends. The Terminal MUST make no request to any other site (SHELL-054).

### TERM-023 Output wraps and can be copied
Output MUST wrap within the Terminal's width at every window and screen size the shell allows, from
320 px wide, so nothing needs horizontal scrolling. A long word or URL MUST wrap too (as PAGE-022
requires of `/cv`), and so MUST the command line and each command shown in the output. The names
`ls` lists MUST wrap onto as many lines as they need, one name a line on a phone 320 px wide. Text in
the output MUST be selectable and copyable as it is on a page. The vim view wraps as TERM-063 sets.

## The phone

### TERM-024 A pocket terminal on phones
On mobile, the Terminal MUST be deliberately a little odd: it MUST look like a pocket terminal, a
small handheld terminal of the site's own design, with a screen that holds the prompt, the command
line and the output, and command keys below or beside it, as TERM-051 to TERM-054 set. Every other
requirement of this spec MUST still hold. While a program runs, the keys MUST include the Stop key
of NODE-039.

### TERM-025 Everything reachable without typing
On mobile, every CV section, the site's story, the spec list and every file MUST be possible to
reach without typing, through the command keys (TERM-051) and the command controls in the output
(TERM-015, TERM-050). When the on-screen keyboard is open, the command line and the newest output
MUST stay visible above it.

### TERM-051 Command keys on the phone
The pocket terminal MUST have command keys that run at least `help`, `about`, `work`, `projects`,
`cv`, `ls` and `clear`, in the order the approved design sets. Every key MUST be a command control
(TERM-015), a button named by the command it runs, with a target of at least 44 by 44 CSS px. While
the vim view is open the keys are vim keys (TERM-066).

### TERM-052 Pocket terminal fits every phone
At every width from 320 px up to the desktop shell's minimum, in portrait and in landscape, 568 by
320 CSS px included, the pocket terminal's screen and keys MUST fit below the shell's header
(SHELL-032) with nothing needing horizontal scrolling, and the output MUST scroll inside the screen.
At 200% text zoom the keys MAY take more rows, or scroll, but none may be cut off or hidden.

### TERM-053 Keys make room for the keyboard
While the on-screen keyboard is open, the command keys MUST give it room, so the command line and
the newest output stay visible above the keyboard (TERM-025). When the keyboard closes, the keys
MUST come back as they were.

### TERM-078 A Tab key on the phone
The pocket terminal's command keys MUST include a Tab key, a button named for completing, at least
44 by 44 CSS px, in the place the approved design sets. With text before the cursor it MUST complete
as Tab does (TERM-076), a second press in a row listing the matches; with none it MUST change
nothing. Pressing it MUST keep the on-screen keyboard open, and focus in the command line. While a
program runs, the Stop key of NODE-039 takes a place among the command keys, and the Tab key's place
in the strip above the on-screen keyboard.

### TERM-054 The drawn case is decoration
The pocket terminal's drawn case MUST be decoration only: it MUST NOT be announced by screen
readers, take focus or carry meaning. It MUST be of the site's own design and MUST NOT copy or trace
any real device. When the CV document has no name, the case MUST leave the name out. A pressed key
MAY show a pressed state, which MUST NOT move or scale when the visitor asks for reduced motion
(TERM-032).

## The CV as JSON in a vim view

### TERM-055 The CV document as a file
The home folder MUST hold a file `cv.json` whose text is the CV document's JSON exactly as the
content source holds it, every key and value in its order, read when the site is built. No part of
it may be typed by hand, and `cat cv.json` MUST show it as it is.

### TERM-056 Filter and print JSON with jq
`jq` MUST take a filter, with jq's filter language, and a path or piped input, and MUST print what
jq prints for them. With no filter, or `.`, it MUST pretty-print the JSON: indented by 2 spaces,
keys in their order, with syntax colors for keys, strings, numbers, booleans and null that carry no
meaning on their own. Input that isn't JSON, or a filter jq can't parse, MUST give a jq error
(TERM-068).

### TERM-057 Pipes between commands
A command line MAY join any commands with `|`, with bash's meaning: each command's output becomes
the next command's input. The output of the commands of TERM-008 MUST be piped as the text they
show, so `work | grep -i rest` works. A command that reads no input MUST run and ignore it, as in
bash, and a `|` with nothing on one side MUST give bash's syntax error.

### TERM-058 Open a file in vim
`vim <path>` and `vim -` with piped input MUST open the vim view: the text shown in place of the
Terminal's output, filling the Terminal window, or the pocket terminal's screen, with line numbers,
a status line and a message line. The status line MUST show the mode, the file's name, whether it is
read only or changed since it was last written, the file type, the cursor's line and column, and how
far through the file the view is. A new file MUST be marked `[New]` in the message line when the
view opens and in the message `:w` gives (TERM-080). `vim` on a folder MUST get the reply TERM-048
sets, and `vim -` with nothing piped or `vim` alone the usage reply (TERM-017), without opening the
view. `vim` on a path that doesn't exist MUST open an empty, new file (TERM-080).

### TERM-059 The cv command opens vim
`cv` MUST run `cat cv.json | jq | vim -` as if typed, and the status line MUST show that pipe.
`help` MUST say what `cv` runs.

### TERM-060 Vim's normal-mode keys and messages
The vim view MUST support at least these keys in normal mode: `h`, `j`, `k`, `l` and the arrow keys,
`w` and `b`, `0` and `$`, `gg` and `G`, `{` and `}`, Page Up and Page Down, `/` with text and Enter
to search, `n` and `N`, `za`, `zo`, `zc`, `zR` and `zM` for folds, `:` with a line number, `:set nu`
and `:set nonu`, `:help`, and `:q` and `:q!`, with the editing keys and commands of TERM-079 and
TERM-080. Its messages MUST be vim's own, such as `E37`, `E45` and `W10`, with vim's wording. An
unknown `:` command MUST show vim's "Not an editor command" error naming it. Escape MUST cancel a
`/` or `:` being typed. The view MUST NOT take Ctrl+D, Ctrl+F or Ctrl+U on any system, nor any other
key a current main browser or screen reader reserves on the visitor's system (TERM-026).

### TERM-061 JSON sections open folded
JSON in the vim view MUST open with each top-level object or array closed to one fold line that
names its key and its number of lines, and everything else open. Each fold line MUST be a control
that opens or closes the fold when clicked, tapped, or activated with Enter or Space, with a target
of at least 24 by 24 CSS px (TERM-034).

### TERM-062 Search highlights and match count
A search MUST highlight every match in view and mark the current one by more than color. The message
line MUST say which match of how many the cursor is on, or that there is no match, and then the
cursor MUST stay where it is.

### TERM-063 Long lines wrap in vim
Long lines in the vim view MUST wrap at a space, each continuation indented under its line, at every
width from 320 px, so nothing needs horizontal scrolling. Line numbers MUST be shown on a line's
first row only.

### TERM-064 Quit vim and its help
`:q`, or the `:q` control in the message line, MUST close the vim view and bring back the Terminal's
output as it was, with the command that opened the view after its prompt, then a new prompt, with
focus in the command line. With changes not yet written, `:q` and its control MUST instead keep the
view open and give vim's `E37` error, and `:q!` MUST close it without writing them (TERM-080).
`:help`, or its control, MUST open the view's keys in a split below the file, and `:q` MUST close
that split first.

### TERM-065 Focus and screen readers in vim
When the vim view opens, focus MUST move into it, and a screen reader MUST announce the file's name,
whether it is read only or new, its number of lines, and that `:q` leaves. The text MUST be readable
with the screen reader's own reading keys, fold lines MUST be buttons that say whether they are
open, and a change to the mode, the status line or the message line MUST be announced once. In
insert mode, what is typed and deleted MUST be announced as in a text field. In normal mode, Tab and
Shift+Tab MUST move focus out of the view's text, Tab to its `:help` and `:q` controls (TERM-064);
in insert mode, Shift+Tab MUST, and Escape then Tab MUST, so focus is never trapped (TERM-026,
TERM-079).

### TERM-066 Vim keys on the phone
On mobile, while the vim view is open, the pocket terminal's command keys MUST become vim keys: `j`,
`k`, `za`, `/`, `n`, `gg`, `G`, `i`, `u`, `:w` and `:q`, and in insert mode `Esc`, in the order the
approved design sets, each a button named by what it does, at least 44 by 44 CSS px. Entering insert
mode MUST open the on-screen keyboard, and a tap on the text MUST move the cursor there. Closing the
view MUST bring the command keys back. Fold lines MUST be tappable.

### TERM-079 Insert mode and editing keys
The vim view MUST edit text as vim does, with at least: `i`, `a`, `I`, `A`, `o` and `O` to enter
insert mode, where typed text is inserted, Backspace and Delete delete, Enter splits the line, Tab
inserts a tab, the arrow keys move, and Escape returns to normal mode; in normal mode `x`, `dd`,
`dw`, `D`, `cw`, `cc`, `C`, `r` with a character, `J`, `yy`, `yw`, `p` and `P`, a count before a
move or any of these, such as `3dd`, and `.` to repeat the last change; `u` to undo and `:redo` to
redo, and Ctrl+R to redo on systems where no current main browser reserves it, such as macOS
(TERM-026). The status line MUST show `-- INSERT --` in insert mode. A click or tap on the text MUST
move the cursor there. Editing a closed fold MUST act on it as vim acts on a closed fold, and a
change inside one MUST open it.

### TERM-080 Write files from vim
`:w` MUST write the view's text to its file, `:w <path>` to that path, and `:wq`, `:x` and `ZZ` MUST
write and close the view, each as vim does, with vim's message saying what was written. Writing MUST
follow TERM-073: the file appears or changes in the shell's file system at once, and a write past
the 1 MB limit MUST give vim's write error, change nothing and keep the view open with its changes.
A view with no file name, as opened by `vim -`, MUST give vim's `E32` error for `:w` without a path.
A path that can't be written, inside a protected folder or a folder that doesn't exist, MUST give
vim's error for a file it can't open for writing, and change nothing. `:q!` MUST close the view
without writing, and closing the Terminal MUST end it with its changes unwritten and no question
asked (TERM-021).

### TERM-081 Protected files in vim
A protected file (TERM-049) MUST open in the vim view marked read only, as vim marks a file it may
not write. It MAY be changed on screen, with vim's `W10` warning at the first change. `:w`, `:wq`
and `:x` MUST give vim's `E45` error, `:w!` vim's error for a file it can't open for writing, and
the file MUST stay as it was. `:w <path>` to a path the visitor may write MUST write the changed
text there, so a visitor can keep an edited copy.

## Keyboard and screen readers

### TERM-026 Ways out of the command line
Focus MUST never be trapped in the command line (WCAG 2.2 success criterion 2.1.2, SHELL-030):
Shift+Tab MUST always move focus out of it; Tab MUST move focus out of an empty command line, or one
holding only spaces before the cursor; and Escape then Tab MUST move focus out whatever was typed,
and Escape MUST NOT clear it. Otherwise Tab completes (TERM-076). The command line's accessible
description and `help` MUST say that Tab completes and how to leave (TERM-077). The shell's
shortcuts MUST keep working while focus is in the command line (SHELL-025 to SHELL-029). The
Terminal MUST add no shortcut that takes over one a current main browser or screen reader reserves
(SHELL-029).

### TERM-027 The command line's name
The command line MUST have an accessible name that says it takes a command. The prompt MUST NOT be
read as part of what was typed.

### TERM-028 Output announced once
After a command runs, its output MUST be announced to screen readers once, without moving focus from
the command line. Output of at most 5 lines, as shown at a desktop width, MUST be announced in full.
Longer output MUST be announced as a one-line summary in site text that names the command and how
many entries, files or lines it showed, such as "work: 4 entries", and the full output MUST stay
available to read with the screen reader (TERM-029). Output that only scrolls into view, such as
earlier output, MUST NOT be announced again. Opening the vim view is announced as TERM-065 sets.

### TERM-029 Headings, lists and buttons in output
In the output, each command and its output MUST form one group named by the command. The Terminal
MUST have one heading that names it, and each command run MUST be a heading one level below it,
holding the command as typed and not the prompt. In a command's output, each section MUST be a
heading one level below the command, and each work, project and education entry a heading one level
below its section, or one level below the command when the command shows a single section, such as
`work`. No level may be skipped. Lists MUST be lists, links MUST be links, and command controls
(TERM-015) MUST be buttons named by the command they run. The reading order MUST follow the visual
order.

### TERM-071 Click the screen to type
A click or tap anywhere on the Terminal's screen, its output included, that isn't on a link or a
control MUST move focus to the command line, without scrolling the output or changing what was
typed. A click that ends a text selection MUST keep the selection and MUST NOT move focus
(TERM-023). On mobile, such a tap MAY open the on-screen keyboard, as tapping the command line does
(TERM-053).

### TERM-072 The cursor shows focus
The command line MUST look like a terminal's: no box, border, outline or background around it,
focused or not. Its block cursor MUST be its focus indicator: filled while the command line has
focus, hollow when it doesn't, each with a contrast of at least 3:1 against the screen behind it
(WCAG 2.2 success criteria 1.4.11 and 2.4.7). Every other control in the Terminal keeps the site's
focus indicator.

### TERM-074 Line-editing keys
The command line MUST take the visitor's system's own line-editing keys, with the block cursor and
any selection shown where they are after each key: Left and Right by character; Cmd+Left and
Cmd+Right on macOS, and Home and End everywhere, to the line's start and end; Option+Left and
Option+Right on macOS, and Ctrl+Left and Ctrl+Right elsewhere, by word; Shift with any of these to
select; Backspace and Delete; Option+Backspace on macOS, and Ctrl+Backspace elsewhere, to delete a
word; Cmd+Backspace on macOS to delete to the line's start; and the system's undo and redo. On macOS
it MUST also take the readline keys a terminal user expects: Ctrl+A and Ctrl+E to the line's start
and end, Ctrl+B and Ctrl+F by character, Ctrl+K to delete to the end, Ctrl+U to delete to the start,
Ctrl+W to delete the word before the cursor, and Ctrl+L to clear the screen as `clear` does, keeping
the line. Selected text in the command line MUST be shown as selected, never hidden, and typing or
deleting MUST replace it, as in a text field.

### TERM-075 Select all and Ctrl+C
Cmd+A on macOS, and Ctrl+A elsewhere, with focus in the command line or the output, MUST select all
of the Terminal's text, the output and the command line, and nothing outside the Terminal, as a
terminal window does. The system's copy then MUST copy that text as shown, without the cursor or any
control's name added. Typing a letter then MUST clear the selection and add the letter to the
command line. Ctrl+C with no text selected MUST cancel what was typed, showing it with `^C` after it
and giving a new prompt, or, while a command line runs, stop it as TERM-069 stops one, saying it was
stopped. Lines waiting behind it MUST show `^C` too and never run. While a program of Node in the
Terminal runs, it MUST stop it as NODE-031 to NODE-033 set, keeping what it printed. Up and Down
keep stepping through the history (TERM-020). No key of this requirement or TERM-074 may take over
one a current main browser or screen reader reserves on the visitor's system (TERM-026, SHELL-029);
in the vim view, its own keys apply (TERM-060).

### TERM-076 Complete words with Tab
Tab with text before the cursor MUST complete the word before the cursor as bash's own completion
does, with no completion scripts: the first word of a command against the site's commands and
aliases, the standard commands, the shell's builtins and keywords, the functions the visitor defined
and the folders of the working folder; any later word, and a word after a redirect, against the
paths in the shell's file system, from the working folder, `/` or `~`. One match MUST be completed,
followed by a space for a command or file and a `/` for a folder. Several matches MUST be completed
as far as they all agree; when that adds nothing, a second Tab in a row MUST list them below the
line, in columns, folders marked as `ls` marks them, then show the prompt and the line again,
unchanged. 100 matches or more MUST first ask bash's `Display all N possibilities? (y or n)`, and
`y` MUST list them. No match MUST change nothing, and focus MUST stay. A word inside quotes MUST
keep its quote. The listed matches are output: they scroll and select as output does and are never
command controls.

### TERM-077 Completions announced
A completion MUST be announced to screen readers once: the line's new text after a completion, or
the number of matches when a second Tab lists them, without reading the list (TERM-028). The command
line's accessible description MUST say that Tab completes and that Escape then Tab leaves, and
`help` MUST say the same in its text about the command line. The keyboard check covers both
(TERM-039).

## Look, motion and accessibility

### TERM-030 The Terminal's own words
Text in the Terminal that isn't CV content, such as the prompt, the command names, their
descriptions, the replies of TERM-011, TERM-016 and TERM-017, and the text of `site`, MUST be in
English, MUST be set by the approved design, and MUST NOT contain a CV fact typed by hand (as
PAGE-006 and SHELL-043 require).

### TERM-031 A look of its own
The Terminal's look MUST be the site's own. It MUST NOT copy or trace the look of macOS's Terminal,
its icon or its default themes, nor any other terminal's, nor any vim color scheme. Text MUST use a
fixed-width font from the site's fonts (PAGE-045). The Terminal MUST match the approved mockup for
each shell, every design value MUST come from tokens and motion values from the motion token source,
and the token check MUST pass over it with no exception added.

### TERM-032 Cursor blink and reduced motion
Output MUST appear at once, never typed out letter by letter. While the command line has focus its
cursor MUST blink, as a terminal's does, and MUST stop blinking, staying filled, within 5 seconds of
the last key press (WCAG 2.2 success criterion 2.2.2). A key press MUST start it blinking again.
When the visitor asks for reduced motion, the cursor MUST NOT blink and no part of the Terminal may
move or scale, except scrolling.

### TERM-033 Forced colors and reduced transparency
With forced colors active, the prompt, typed commands, output, links, command controls, the command
line, its cursor, focus indicators and, on mobile, the pocket terminal's screen and keys MUST stay
visible and distinguishable. None may rely on a background image or a background color alone. When
the visitor asks for reduced transparency, the Terminal's glass MUST become a solid surface, with
nothing behind it showing through.

### TERM-034 Minimum size of controls
Every control in the Terminal, including command controls in the output, MUST have a target of at
least 24 by 24 CSS px (WCAG 2.2 success criterion 2.5.8), or larger where this spec (TERM-051) or
the approved design sets it.

### TERM-035 WCAG AA in every state
The Terminal MUST conform to WCAG 2.2 Level AA in every state: just opened, after `help`, with the
vim view open (folded, with a fold open and a search, and with its key help), after an unknown
command, after `ls`, inside a folder after `cat`, after `clear`, with a long command typed and, on
desktop, after `specs`, with its menu open, minimized, maximized, and as one of two open windows,
and on mobile, as the pocket terminal in portrait and in landscape, and with the on-screen keyboard
open, and with the vim view and its vim keys. It MUST keep all content and function at 200% browser
zoom and text-only zoom, at 400% zoom on a window 1280 px wide, and with text spacing overridden as
WCAG 2.2 success criterion 1.4.12 describes.

## Offline

### TERM-036 Every command works offline
After one complete online visit to the site root or `/cv`, the Terminal MUST open and every command
MUST give the same output with no network as online, in the site's fonts (SHELL-052). No command
MUST need the network, so the Terminal MUST show no offline message.

### TERM-070 The shell loads on first opening
The shell's code (TERM-067, TERM-068) MUST NOT be part of what the site root or `/cv` load. It MUST
load when the Terminal first opens in a visit, and the site's offline copy MUST hold it after one
complete online visit (TERM-036). The site root's gzipped script, not counting the CV's text, MUST
stay within the size budget the site's build sets. After the Terminal is opened, the shell MUST be
ready within 1 s on a desktop connection, and within 3 s with the network and CPU slowed as
Lighthouse's mobile profile slows them. Until it is ready, the starter command controls, the prompt
and the command line MUST show and take typing, and command lines run before then MUST run in order
once it is. If it can't load, the Terminal MUST say so in site text, with a control that tries
again.

## Traceability and checks

### TERM-037 Requirement IDs on elements
Every element that implements a requirement in this spec MUST carry `data-req` with the
requirement's ID, such as `data-req="TERM-056"`, listing every requirement it implements, and the
requirement traceability check MUST pass.

### TERM-038 Accessibility and other-site checks
The accessibility check (PAGE-050, SHELL-056) MUST cover every Terminal state TERM-035 lists, at a
phone width and a desktop width. The other-site check (PAGE-055) MUST cover opening the Terminal and
running every command.

### TERM-039 The keyboard check
The keyboard check (SHELL-057) MUST, at a desktop width and with the keyboard alone, open the
Terminal from the dock, run `help`, run a command from its output with Enter, recall a command with
the Up arrow, run `cv`, move with `j`, open a fold with `za` and leave the vim view with `:q`, leave
the empty command line with Tab and come back with Shift+Tab, complete `ab` to `about ` with Tab and
leave the typed line with Escape then Tab, open `vim todo`, type a line in insert mode, write it
with `:wq` and confirm `cat todo` shows it, reach the dock with the shell's shortcut, and close the
Terminal with `exit`, confirming a visible focus indicator and where focus lands at each step. In
the command line, the visible focus indicator is its filled cursor (TERM-072), and the check MUST
confirm that the cursor is filled there and hollow once focus leaves. It MUST also, in the command
line, move to the line's start and end and by word with the keys TERM-074 sets for the check's
system, delete a word, select all with the key TERM-075 sets and confirm the selection holds the
Terminal's text and nothing else, and cancel a typed line with Ctrl+C. From every state it reaches
with focus in the command line or the vim view's text, typed text and insert mode included, it MUST
confirm that focus leaves that element in at most two key presses (Escape, then Tab), and in one
with Shift+Tab, and that no later Tab is taken.

### TERM-040 The Terminal content check
A Terminal content check MUST run every CV command in each shell and confirm that its output holds
every shown field the CV document holds for that section, in the CV document's order, and that
`cat cv.json`, `cat cv.json | jq` and the vim view opened by `cv` hold the CV document's JSON
exactly, every key and value in its order. It MUST also list every folder of the file system and
`cat` every file, confirming there is one file per CV entry and per spec and that each shows what
the matching named command shows for that entry. It MUST read the expected fields and entries from
the CV document, not from a hand-written list. It MUST also run, in each shell, a pipe from a
command of TERM-008 into `grep`, a `grep` over the work folder, a `jq` filter on `cv.json`, a file
made, moved and removed in the home folder, a write to a protected file, and a command line that
never ends, confirming each gives what TERM-049, TERM-056, TERM-057, TERM-069 and TERM-073 set.

### TERM-041 The offline check
The offline check (SHELL-059) MUST also open the Terminal with no network at a phone width and a
desktop width and run every command `help` lists, confirming each output matches the online one.

### TERM-042 One run, within the budget
The checks of this spec MUST run in the same one command and on the same pull requests as those of
the CV page and the OS shell (PAGE-048, SHELL-060), give the same result locally and on the pull
request, and name the shell, the state, the width and the command in every failure. The whole check,
with every later feature's parts, stays within the latest feature's budget on the owner's machine
(PLAY-088).

### TERM-083 Shell output compared with bash
For a fixed list of at least 30 command lines that use only the standard commands of TERM-068 over
the CV's files, covering every feature of TERM-067 and every command of TERM-068, the Terminal's
output and error output, each compared on its own, and its exit status MUST be the same as bash's
with GNU tools on the same files, every time the tests run. The exceptions are where TERM-044,
TERM-045 or TERM-049, or a difference TERM-068 allows, sets otherwise, and the `bash: line N: `
prefix bash adds when it reads commands from a file rather than a prompt. The commands of TERM-008,
the replies of TERM-016 and TERM-048, and command controls (TERM-015) are this site's and are not
compared.

### TERM-084 Completion compared with bash
For a fixed list of at least 20 partly typed command lines, of commands, files, folders and paths in
quotes, on the same files, a first and a second Tab MUST give the line and the list that bash 5's
own completion gives, with no completion scripts, in every case, compared as TERM-083 compares.
