# Node in the Terminal
prefix: NODE
code: packages/web/src/apps/terminal/program, packages/web/test/terminal/program

`node` and `ts-node` in the Terminal: a visitor writes a JavaScript or TypeScript file, runs it, and
sees its output and errors as Node would show them. Programs run in a sandbox in the browser, so
none can harm the site, and Ctrl+C always ends one. It behaves like Node, but isn't Node.

**Shells**: desktop and mobile. On mobile, programs run in the pocket terminal, with a Stop key.

**Offline**: JavaScript runs offline after one complete online visit. TypeScript needs the network
once, to download it: it is several megabytes and most visitors never ask for it, so it isn't part
of the copy every visit stores (PLAY-009).

## Commands

### NODE-001 Run a file with node
The Terminal MUST offer `node <file> [args]`, which runs a JavaScript or TypeScript file from the
Terminal's files, resolved from the working folder. A TypeScript file run this way MUST run without
its types being checked. A script in a protected folder, such as a site file, MUST run if it can be
read.

### NODE-002 Check types, then run with ts-node
The Terminal MUST offer `ts-node <file> [args]`, and `tsnode` as the same command, which check a
TypeScript or JavaScript file's types and run it only if they find no error.

### NODE-003 Run code from the command line
`node -e <code>` and `node -p <code>` MUST run the code given, `-p` printing its result.

### NODE-004 No interactive mode
`node` and `ts-node` with no script MUST say in site text that there is no interactive mode and how
to run a file, set the status to 1 and return to the prompt.

### NODE-005 Version, help and unknown options
`--version` and `-v` MUST print a version that says this is a browser runtime and not Node itself.
`--help` and `-h` MUST list what's offered. An unknown option MUST give Node's `bad option` error,
with status 9.

### NODE-006 Only as a whole line
A line that uses these commands as part of a pipe, a redirect, a list, a loop, a function or a
script MUST run none of them, say in site text that they run only on a line of their own, and set
the status to 1.

### NODE-007 Listed in help and completion
`help` and Tab completion MUST include these commands.

## Running

### NODE-008 Programs behave as in Node
A program MUST behave as a Node program does for what this spec lists: top-level code runs, then
timers and promises, and it ends when nothing is left to do. A program MUST keep the text it started
with when its file changes while it runs. A set of test programs that use only what NODE-012 and
NODE-013 list MUST print the same text here as under Node, leaving out stack lines and the version
line. Programs run on the browser's own JavaScript engine, which differs by browser in small ways, such as the
wording of its error messages and stack lines.

### NODE-009 Output shows as it is printed
Standard output and standard error MUST appear in the Terminal while the program runs, in the order
they were printed, within a quarter of a second of being printed.

### NODE-010 Exit code as the status
The status after a program (`$?`) MUST be its exit code: the value given to `process.exit` or
`process.exitCode`, 0 when it ends normally, 1 after an uncaught error, and 130 when stopped.

### NODE-011 Values print as in Node
Values MUST print as Node prints them for primitives, objects, arrays, `Map`, `Set`, dates, errors,
functions, classes and circular references, without color.

### NODE-012 Globals and process
Programs MUST have these globals: `console`, `process`, `Buffer`, `URL`, `URLSearchParams`,
`TextEncoder`, `TextDecoder`, `structuredClone`, `performance`, `setTimeout`, `setInterval`,
`setImmediate`, `queueMicrotask` and their clearing functions, and in a CommonJS file `require`,
`module`, `exports`, `__filename` and `__dirname`. `process` MUST offer `argv`, `env`, `cwd`,
`chdir`, `exit`, `exitCode`, `platform`, `version`, `versions`, `pid`, `hrtime`, `uptime`,
`memoryUsage`, `nextTick`, `stdout.write`, `stderr.write`, and `on` for `exit`, `SIGINT`,
`uncaughtException` and `unhandledRejection`.

### NODE-013 Built-in modules
Programs MUST be able to load, by `require` or `import` and with or without the `node:` prefix:
`fs`, `fs/promises`, `path`, `events`, `util`, `assert`, `os`, `timers`, `timers/promises`, `buffer`
and `url`. For the functions that exist, behavior MUST match Node's;
`docs/notes/terminal-node/contracts/node-api.md` lists which functions each module offers, and `--help` points
to that list.

### NODE-014 Load other files by path
Programs MUST be able to load other files from the Terminal's files by relative path, by `require`
or `import`. `.mjs` files and `import` MUST work as modules, including top-level `await`.

### NODE-015 Environment and working folder
`process.env` MUST start from the shell's exported variables and `process.cwd()` from its working
folder. Changes to them MUST NOT outlive the program.

### NODE-016 Standard input has ended
Standard input MUST read as already ended.

## Errors

### NODE-017 Form of an uncaught error
An uncaught error MUST show as Node shows it: the file and line, that line of code, a marker under
the place, the error's name and message, its stack, and then the version line.

### NODE-018 Syntax errors run nothing
A syntax error MUST show in the same form, and none of the program MUST run. A file that isn't
JavaScript or TypeScript MUST give the error Node's parser gives.

### NODE-019 Unhandled promise rejections
A promise rejected with nothing to catch it MUST end the program as an uncaught error does, unless
the program handles `unhandledRejection`.

### NODE-020 Missing scripts and modules
A missing script, or a module not offered, MUST give Node's form of `Cannot find module`. A module
of Node's that isn't offered, such as `http`, `child_process` or `crypto`, MUST also say that it
isn't available in this Terminal. Stack lines and error lines MUST refer to the visitor's files and
lines, including for TypeScript.

### NODE-021 Type errors run nothing
A type error from `ts-node` MUST show its file, line, column, code and message, and set the status
to 1, with nothing run.

## Sandbox

### NODE-022 No access to the site
A program MUST have no access to the page, the shell, other apps, the site's storage or cookies, or
the visitor's data, and MUST reach the Terminal's files only as NODE-029 sets.

### NODE-023 No network requests
A program MUST NOT be able to make a request to any site, this one included. Requests it tries MUST
fail with an error it can catch and read, so nothing typed in the Terminal leaves the browser
(TERM-022).

### NODE-024 The page keeps responding
While a program runs, however it loops, blocks or prints, the shell, its windows, the Terminal's
screen and the rest of the page MUST keep responding to input (TERM-069). Running out of memory is
the one exception (NODE-028): browsers offer a page no firm cap on a program's memory, so a program
that allocates without end can make the browser end the tab.

### NODE-025 No threads or processes
A program MUST NOT be able to start further threads or processes, and any it tries MUST fail with an
error it can read.

### NODE-026 Stopped after 1 MB of output
A program that prints 1 MB MUST be stopped with the message of TERM-069, keeping what the Terminal
shows, and with status 130. The Terminal MUST keep responding while it prints.

### NODE-027 No time limit, but a notice
No time limit MUST apply to a program. After 5 seconds with nothing printed, the Terminal MUST show
one line in site text saying that it is still running and how to stop it.

### NODE-028 Out of memory
Where the browser reports that a program ran out of memory, the program MUST end with a message in
site text saying so, and the status 1.

## Files

### NODE-029 Reads and writes the Terminal's files
A program MUST see the Terminal's files, read and write them as the visitor can, with the same
protected files, owners and 1 MB of space (TERM-049, TERM-073). Refused writes MUST give Node's form
of the error (`EACCES`, `ENOENT`, `ENOSPC`, `EISDIR`), and MUST change nothing.

### NODE-030 What a program wrote stays
What a program wrote MUST be in the Terminal's files once it ends, including when it was stopped, as
far as it had got. It MUST also be seen by the program itself at once.

## Stopping and signals

### NODE-031 Ctrl+C ends a program
Ctrl+C with no text selected, while a program runs and has no `SIGINT` handler, MUST end it within a
second, in each of the three current main browser engines, however it is behaving: show `^C`, keep
what it printed, set the status to 130 and give a new prompt. Lines typed while a program runs MUST
wait and run in order once it ends, but those waiting behind a program ended this way MUST be
dropped as TERM-075 drops them. With text selected, Ctrl+C MUST copy it, and the program MUST carry
on.

### NODE-032 A program can handle Ctrl+C
With a `SIGINT` handler, the first Ctrl+C MUST call the handler as soon as the program can run it,
and the program MUST carry on as the handler decides. An error thrown inside the handler MUST end
the program as any uncaught error does.

### NODE-033 A second Ctrl+C always ends it
A second Ctrl+C for a running program MUST always end it as NODE-031 does, handler or not, so no
program can refuse to stop.

### NODE-034 Closing the Terminal ends a program
Closing the Terminal, resetting it or leaving the page MUST end a running program.

### NODE-035 When exit handlers run
A program's `exit` handlers MUST run when it ends by itself or by `process.exit`. They MUST NOT run
when it is ended by NODE-031 or NODE-033.

## TypeScript

### NODE-036 Nothing loads before the first run
No code for running programs MUST load before the first program runs in a visit, and TypeScript MUST
NOT load before the first TypeScript run, keeping what the Terminal loads at first open as it is
(TERM-070). The site's offline copy MUST hold the code for running JavaScript after one complete
online visit.

### NODE-037 Where TypeScript comes from
The first TypeScript run MUST use the Playground's copy of TypeScript if this browser has one. With
none, the Terminal MUST say it is downloading and show how far along it is. Ctrl+C MUST stop that
wait, and the line it began MUST end with status 130. With no copy and no network, the Terminal MUST
say that TypeScript has to be downloaded once with a connection and how large it is, and set the
status to 1. Once downloaded, TypeScript MUST work offline.

### NODE-038 Strict checks that know the runtime
`ts-node` MUST check with strict options and types for the program's globals and the modules of
NODE-013, so valid code that uses them shows no error.

## Phone, keyboard and screen readers

### NODE-039 Stop key on the phone
While a program runs, the pocket terminal MUST offer a Stop key, a button at least 44 by 44 CSS px
in the place the approved design sets, that does what Ctrl+C does. With nothing running, Stop MUST
NOT be offered, or MUST be shown as unavailable, as the approved design sets.

### NODE-040 Output announced in batches
Output printed while a program runs MUST reach screen readers in batches, at most once a second, and
the program's end MUST be announced once with its status.

### NODE-041 Newest output stays in view
New output MUST keep the end of the output in view unless the visitor has scrolled back, until they
return to the end. With reduced motion set, this MUST NOT animate.

## Amendments of older specs

### NODE-042 (removed)

## Checks

### NODE-043 Browser checks of running programs
Every pull request's automated checks MUST cover, in a real browser: a program's output while it
runs, an endless loop with the shell still responding, Ctrl+C on that loop, a second Ctrl+C past a
handler, an error's form, a program that tries to reach the page and the network, and running
offline. A failure MUST say what failed.
