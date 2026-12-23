# Contract: Traceability Check Command and Report

**Spec**: [specs/traceability.md](../../../../specs/traceability.md) | **Data model**: [data-model.md](../data-model.md)

This is the check's only interface. The owner runs it locally, and the pull-request workflow
runs the same command ([ci.md](ci.md)). The contract is the command, its exit codes and the
exact text of the report. A local run runs this same command as one of its checks
([local-verify.md](local-verify.md)).

## Command

```sh
npm run traceability
```

- Run from the repository root. The check reads the files under the current directory and
  nothing else.
- Takes no arguments. Any argument is a usage error (exit code 2).
- Makes no network requests (TRACE-027).
- Writes nothing to disk.

Behind the script:

```sh
node --permission --allow-fs-read=. --allow-addons tools/traceability/src/main.js
```

npm runs scripts from the repository root, so `.` is the repository. If Node doesn't accept a
relative path there, the script uses `*` instead (research.md, R9).

The permission flags grant no network and no disk writes, so Node itself refuses any network
call (research.md, R9). Tests run the same file with the same permission grants, with a sample
project as the working directory. Their read scope also covers the repository, so Node can load
the check and its parser from outside the sample project.

## Exit codes

| Code | Meaning |
|------|---------|
| `0` | Pass: no problems (TRACE-020) |
| `1` | Fail: at least one problem was reported (TRACE-020) |
| `2` | The check itself couldn't run, e.g. an unexpected argument, a Node version older than 26 (its permission model can't block the network, so TRACE-027 wouldn't hold), a Node that can't load the check, or an internal error. The message goes to stderr |

`main.js` is plain JavaScript, so it can give code 2 even on a Node too old to load TypeScript.
A Node without the `--permission` flag (Node 22 before 22.13, Node 23 before 23.5, and older
lines) rejects the command line itself, with Node's own exit code 9, before any script runs.
That code isn't 1 either, so it can't be taken for problems found.

A pull-request run fails on any non-zero code.

## Output streams

- The report goes to **stdout**, and only the report.
- **stderr** carries usage errors, internal errors and any runtime warnings. Nothing on stderr
  is part of the report, so TRACE-024 and TRACE-026 apply to stdout.
- These rules describe the check itself. `npm run traceability` also prints npm's own banner
  (`> traceability` and the command) before the report, unless it's run with `--silent`. The
  banner isn't part of the report, so tests compare the report from
  `npm run --silent traceability`.

## Report format

The report is plain text, UTF-8, with `\n` line endings. It has two parts: one line per problem,
sorted as described in [data-model.md](../data-model.md#problem), then the summary. When there
are problems, one empty line separates the two parts. With no problems, the report starts at
the summary. The report ends with a single `\n` after the result line.

### Problem line

```text
<file>:<line>:<column> <type> <subject>: <detail>
```

- `<file>` is relative to the repository root, with `/` separators. `<file>:<line>:<column>`
  can be clicked in most terminals and editors (TRACE-022).
- `<type>` is one of the nine problem types in the data model.
- `<subject>` is the requirement's ID, the spec's area for `no-requirements`, or, in double quotes,
  the text as written when it's malformed, a prefix or a file that can't be read.
- `<detail>` is one short sentence, the same for the same situation in every run.

Problem lines by type, with made-up paths, where `<ID>` stands for an ID such as `TERM-056`:

```text
specs/example.md:22:5 uncovered <ID>: no test references this requirement
specs/example.md:26:5 uncovered <ID>: only skipped, disabled or placeholder tests reference this requirement
src/clock.test.ts:29:17 unknown-reference <ID>: its spec defines no such requirement
src/clock.test.ts:31:17 unknown-reference <ID>: no spec has the prefix CLOCK
src/Clock.tsx:8:20 removed-reference <ID>: this requirement was removed
src/clock.test.ts:36:13 malformed "TERM-1": not a requirement ID of the form PREFIX-###
specs/terminal.md:46:5 malformed "TERM-1": a requirement ID in this spec must be TERM- followed by exactly three digits
specs/example.md:34:5 duplicate-id <ID>: defined 2 times, on lines 34 and 37
specs/typo.md:2:9 bad-prefix "Typo": a prefix is 2 to 10 capitals or digits, a capital first
specs/no-prefix.md:1:1 bad-prefix "": spec has no prefix: line under its title
specs/twin.md:2:9 bad-prefix "TWIN": specs/shared.md has this prefix too
specs/empty.md:1:1 no-requirements empty: spec defines no requirements
specs/example.md:64:5 stale-plan <ID>: still marked planned, but work/GH-1/plan.md is done
src/broken.test.ts:3:7 unreadable-file "src/broken.test.ts": cannot be parsed: Unexpected token
```

An `uncovered` detail is one of four sentences, depending on which tests reference the
requirement:

- none: `no test references this requirement`
- only skipped, disabled or placeholder tests:
  `only skipped, disabled or placeholder tests reference this requirement`
- only tests inside calls the check doesn't recognize (research.md, R4):
  `only tests inside calls the check doesn't recognize reference this requirement`
- both kinds, and no counting test:
  `only skipped, disabled or placeholder tests, or tests inside calls the check doesn't recognize, reference this requirement`

### Summary

The summary is always printed (TRACE-023). Every problem type is listed, including zeros, in the
data model's order.

Failing run:

```text

Summary
  Specs checked:                2
  Active requirements checked:  31
  Planned requirements:         2
  Requirements covered:         29
  Problems:                     12
    uncovered                   2
    unknown-reference           2
    removed-reference           1
    malformed                   2
    duplicate-id                1
    bad-prefix                  1
    no-requirements             1
    stale-plan                  1
    unreadable-file             1

FAIL: 12 problems found.
```

Passing run:

```text
Summary
  Specs checked:                12
  Active requirements checked:  640
  Planned requirements:         0
  Requirements covered:         640
  Problems:                     0
    uncovered                   0
    unknown-reference           0
    removed-reference           0
    malformed                   0
    duplicate-id                0
    bad-prefix                  0
    no-requirements             0
    stale-plan                  0
    unreadable-file             0

PASS: all 640 active requirements in 12 specs are covered.
```

No specs, or no `specs/` folder. References are still checked, so this run can still fail:

```text
Summary
  Specs checked:                0
  ...

PASS: no specs found, so there are no requirements to cover.
```

When that run fails, because references are still checked, the result line says both:

```text
FAIL: 2 problems found. No specs found.
```

The singular forms (`1 problem`, `1 spec`) are used when the count is 1. The passing line depends on
N, the number of active requirements in M specs:

- N of 2 or more: `PASS: all N active requirements in M specs are covered.`
- N of 1: `PASS: the 1 active requirement in M specs is covered.`
- N of 0, when the specs define only planned and removed requirements:
  `PASS: M specs define no active requirements, so there are none to cover.`, or
  `PASS: 1 spec defines no active requirements, so there are none to cover.`

## Stability guarantees

- The same files produce byte-identical stdout and the same exit code, on any machine, with or
  without a network connection (TRACE-024, TRACE-026, TRACE-027).
- Output never contains absolute paths, timestamps, durations, colors or anything that depends
  on the machine, the locale or the terminal.
- The problem-line grammar and type names are stable. Other tools may rely on them.
