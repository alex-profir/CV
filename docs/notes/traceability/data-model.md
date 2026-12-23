# Data Model: Requirement Traceability Check

**Spec**: [specs/traceability.md](../../../specs/traceability.md) | **Research**: [research.md](research.md)

The check holds everything in memory for one run. Nothing is stored between runs, and nothing is
written to disk. The local full run and the sign-off do
keep a result on the owner's machine. Their entities are at the end, under
[The local full run and the sign-off](#the-local-full-run-and-the-sign-off-added-2026-10-29). The model below is the in-memory shape the check builds while it reads the
repository, and the rules it applies to each piece. Field names are descriptive. The code may
name them differently.

All file paths in the model are relative to the repository root, with `/` as the separator, so
a run on macOS and a run on Linux produce the same text (TRACE-024, TRACE-026). Lines and columns
count from 1.

## Location

Where something was found. Every problem carries one (TRACE-022).

| Field | Type | Notes |
|-------|------|-------|
| `file` | string | Relative POSIX path, e.g. `specs/terminal.md` |
| `line` | integer ≥ 1 | |
| `column` | integer ≥ 1 | Column of the first character of the ID or text involved. `1` when the problem has no narrower position (missing prefix, unreadable file with no parse position) |

## Spec

One `specs/<area>.md` file (TRACE-001), in asf's format: a title, a `prefix:` line and other header
lines, then one level-3 heading per requirement.

| Field | Type | Notes |
|-------|------|-------|
| `area` | string | The file's name without `.md`, e.g. `os-shell` |
| `file` | string | `specs/<area>.md` |
| `title` | string \| null | The text of the first heading, when it is a level-1 one |
| `prefix` | string \| null | The value of the `prefix:` line, or null when it's missing or not a prefix |
| `prefixText` | string \| null | The raw value after `prefix:`, or null when the line is missing |
| `prefixLocation` | Location | The prefix's value, or line 1 when missing |
| `entries` | RequirementEntry[] | Every requirement heading, in file order |

**Validation rules**

- An area's name is lower-case letters, digits and hyphens, so `specs/README.md` is no spec, and
  neither is a file in a folder of `specs/`. A spec that can't be read produces an `unreadable-file`
  problem (TRACE-029).
- Before parsing, HTML comments (`<!-- … -->`) and fenced code blocks are blanked out while
  keeping line numbers. Text inside them is never a header or a definition. A `<!--` inside an
  inline code span on the same line, or one that no later `-->` closes, is plain text.
- The header is the lines after the title up to the first blank one. A `prefix:` line further down
  is text.
- A prefix is 2 to 10 capital letters or digits, a capital first. A missing or other value produces
  one `bad-prefix` problem, and so does a prefix an earlier spec has too (TRACE-003). A spec with no
  valid prefix gets no other problem, as its IDs can't be told from other headings.
- A spec with a valid prefix and no well-formed entries produces a `no-requirements` problem
  (TRACE-008).

## RequirementEntry

One heading of a spec that starts with something that looks like a requirement ID (TRACE-004):
`### TERM-056 Title`, `### TERM-057 (removed)`, or a title ending in `· planned → KEY`.

| Field | Type | Notes |
|-------|------|-------|
| `rawId` | string | The ID as written, e.g. `TRACE-003`, `TRACE-1`, `trace-001` |
| `wellFormed` | boolean | `rawId` is the spec's prefix, a hyphen and exactly three digits |
| `state` | `active` \| `planned` \| `removed` | `removed` when the heading has `(removed)` in place of a title (TRACE-005), `planned` when it ends in `· planned` or `· planned → KEY`, else `active` |
| `key` | string \| null | The work a planned requirement waits for, when it names one |
| `location` | Location | Position of the ID |

**Validation rules**

- Only level-3 headings (`### `) are read. A heading is an entry when it starts with the spec's own
  prefix in any letter case, at most one character that isn't a letter or digit, and a digit, or with
  any other well-formed prefix, a hyphen and a digit. Other headings group requirements and are
  ignored.
- IDs mentioned anywhere else in the spec are never entries (TRACE-004).
- An entry with `wellFormed = false` produces a `malformed` problem (TRACE-006).

## Requirement

A well-formed ID defined in a spec. Derived from the spec's entries.

| Field | Type | Notes |
|-------|------|-------|
| `area` | string | From the spec |
| `id` | string | The ID, complete on its own (TRACE-009) |
| `state` | `active` \| `planned` \| `removed` | When it is defined more than once, the state that asks most of the tests: `active`, then `planned`, then `removed` |
| `definitions` | RequirementEntry[] | Every heading that defines this ID in the spec, in file order |

**Validation rules**

- `definitions.length > 1` produces one `duplicate-id` problem. It is located at the first definition
  and names every line (TRACE-007), whatever the states.
- Only `active` requirements need coverage (TRACE-002, TRACE-005, TRACE-015).
- A `planned` requirement that finished work built produces a `stale-plan` problem (TRACE-002): a
  `work/<key>/plan.md` whose header says `status: done`, where `<key>` is the entry's `key`. A done
  plan that only names the ID doesn't count: later work may have marked it planned again.
- A heading of another level that starts with one of the spec's IDs, and a file name in `specs/` that
  isn't lower-case letters, digits and hyphens, each give a `malformed` problem (TRACE-001,
  TRACE-004). `README.md` and names that start with `_` are passed over.

**Coverage state** (for an active requirement)

```text
                ┌─ at least one counting test references it ────────────▶ covered
                ├─ only skipped/disabled/placeholder tests do ──────────▶ uncovered (note: "only skipped…")
requirement ────┼─ only tests inside unrecognized calls do ─────────────▶ uncovered (note: "only tests inside calls…")
                ├─ both kinds do, and no counting test ─────────────────▶ uncovered (note names both)
                └─ no test references it ───────────────────────────────▶ uncovered
```

## TestNode

A test or group of tests declared in a test file. The check reads test files statically, without
running them (see research.md, R4 and R5).

| Field | Type | Notes |
|-------|------|-------|
| `kind` | `test` \| `group` | `test`/`it` declare tests, `describe`/`suite` declare groups |
| `file` | string | The test file |
| `titleTexts` | TextSpan[] | Literal text of the title. A template literal gives one span per literal part. A non-literal title gives none |
| `tagTexts` | TextSpan[] | Each literal tag value from the declaration's options |
| `markedInactive` | boolean | Statically marked skipped, disabled or placeholder in the code (see rules) |
| `unrecognized` | boolean | A call rooted at `test`, `it`, `describe` or `suite` whose shape isn't recognized. It's kept only so its title is checked and its nested tests are known not to count |
| `parent` | TestNode \| null | The enclosing group, if the declaration is lexically inside a group's callback |

`TextSpan` is a piece of literal source text plus the Location of its first character.

**Validation rules**

- A test counts toward coverage only when neither it nor any ancestor group is `markedInactive`
  or `unrecognized` (TRACE-012).
- `markedInactive` is true when the declaration uses a `.skip` or `.todo` modifier, when its
  options set `skip` or `todo` to a truthy literal, when a literal decides that it never runs
  (`.skipIf(true)`, `.runIf(false)`, `.each([])`, `.for([])`), when a test has no function body
  or a group has no callback (a placeholder), or when a test body calls the context's `skip()`
  as a top-level statement in a way that always skips. Runtime-conditional forms (`.skipIf(…)`
  and `.runIf(…)` with a non-literal argument, computed option values) don't mark anything.
  The full table is in research.md, R4.
- A test's effective references are the references in its own `titleTexts` and `tagTexts` plus
  those of every ancestor group (TRACE-010). A group with no tests covers nothing.
- Text in a test file outside a title or tag, such as comments, assertions, helper strings or
  `.step` titles, is never read (TRACE-011).
- A call rooted at `test`, `it`, `describe` or `suite` whose shape the reader doesn't recognize
  is not a test or group, and tests nested inside it never count, so an unsupported form can
  never fake coverage. References in its title are still checked (research.md, R4). Calls rooted
  at any other name are ignored.

## Reference

One occurrence of something ID-like in a test or group title or tag, or one value of a
`data-req` attribute (TRACE-010, TRACE-013).

| Field | Type | Notes |
|-------|------|-------|
| `text` | string | The token as written, e.g. `CONTENT-003`, `content-3` |
| `source` | `test` \| `group` \| `data-req` | Where it was found |
| `location` | Location | Position of the token's first character |
| `counts` | boolean | For `test`/`group` sources: the reference sits on a node whose tests can count. Always false for `data-req` |
| `classification` | `valid` \| `unknown` \| `removed` \| `malformed` | See below |

**Finding tokens**

- In a title or tag, every run of letters, digits, `-` and `_` is examined. It is a reference when it
  has the form of an ID, 2 to 10 capital letters or digits with a letter first, a hyphen and three
  digits, or when it starts, in any letter case, with a spec's prefix, a hyphen and a digit
  (TRACE-018). `SHA` is no spec's prefix, so a name such as `SHA-256` is not a reference.
- In a `data-req` value, the value is split on whitespace and every piece is one reference.
  An empty value is one `malformed` reference with empty text.

**Classification** (TRACE-016 to TRACE-019)

```text
token is a prefix, a hyphen and exactly 3 digits?
 ├─ no  ─────────────────────────────────────────────────────▶ malformed
 └─ yes ─▶ a spec defines that ID?
            ├─ no  ──────────────────────────────────────────▶ unknown (no such prefix, or no such requirement)
            └─ yes ─▶ every definition removed?
                       ├─ yes ───────────────────────────────▶ removed
                       └─ no  ───────────────────────────────▶ valid (planned ones included, TRACE-019)
```

- When a spec couldn't be read or has no valid prefix, a reference with a prefix no spec has isn't
  classified, as it may be that spec's. That spec's own problem already fails the check.
- Every `unknown`, `removed` and `malformed` reference is a problem, including references on
  inactive tests and on groups with no tests (TRACE-012, TRACE-016 to TRACE-018).
- A `valid` reference with `counts = true` covers its requirement. One test with several valid
  references covers each of them (TRACE-010).

## DataReqAttribute

One `data-req` attribute in UI source (TRACE-013). It yields one Reference per value.

| Field | Type | Notes |
|-------|------|-------|
| `file` | string | A UI source file (see research.md, R6) |
| `valueSpan` | TextSpan | The attribute's literal value |

**Validation rules**

- The attribute is a JSX attribute named `data-req`, or an object-literal property with the key
  `'data-req'`.
- The value is read only when it's a literal: a string, or a template literal without
  substitutions. A bare JSX attribute, `<div data-req />`, is an empty value, so it's
  `malformed`. A computed value can't be checked statically and is skipped. This limitation is
  recorded in research.md, R6.

## Problem

A finding that fails the check (TRACE-020).

| Field | Type | Notes |
|-------|------|-------|
| `type` | ProblemType | See the table below |
| `subject` | string | The ID, the malformed text, the spec's area, the prefix or the file involved |
| `location` | Location | Where it was found. For `uncovered`, the requirement's definition (TRACE-022) |
| `detail` | string | One short sentence, e.g. `no test references this requirement` |

| `type` | Meaning | Requirement |
|--------|---------|-------------|
| `uncovered` | Active requirement with no counting test | TRACE-015, TRACE-012 |
| `unknown-reference` | Reference to an ID no spec defines | TRACE-016 |
| `removed-reference` | Reference to a removed requirement | TRACE-017 |
| `malformed` | Malformed ID in a spec's requirement heading, or a malformed reference | TRACE-006, TRACE-018 |
| `duplicate-id` | Same ID defined more than once in one spec | TRACE-007 |
| `bad-prefix` | Missing or invalid prefix, or one another spec has too | TRACE-003 |
| `no-requirements` | Spec with no requirements | TRACE-008 |
| `stale-plan` | Requirement still marked planned that finished work built | TRACE-002 |
| `unreadable-file` | A spec, test or UI file the check needs but can't read or parse | TRACE-029 |

**Ordering** (TRACE-024): problems are sorted by `file` (plain code-unit comparison, not
locale-aware), then `line`, then `column`, then by the type order in the table above, then by
`subject`. Two runs over the same files therefore list problems in the same order.

## Report

The output of one run (TRACE-021, TRACE-023).

| Field | Type | Notes |
|-------|------|-------|
| `problems` | Problem[] | All problems from the run, sorted |
| `specs` | integer | Specs checked, those with a valid prefix |
| `activeRequirements` | integer | Active requirements in them |
| `plannedRequirements` | integer | Planned requirements in them |
| `coveredRequirements` | integer | Of the active ones, how many are covered |
| `countsByType` | map ProblemType → integer | Every type is listed, including zeros, in table order |
| `result` | `pass` \| `fail` | `fail` exactly when `problems` is not empty (TRACE-020) |

The text rendering of the report is defined in [contracts/cli.md](contracts/cli.md).

## The local full run and the sign-off (added 2026-10-29)

These entities belong to `npm run verify:feature` and `npm run signoff` (research.md, R14 to R18), not to
the check. Unlike the check, they keep a result between runs, on the owner's machine only.

### TestSet

Which tests a run includes (TRACE-030, research.md R14).

| Field | Type | Notes |
|-------|------|-------|
| `name` | `fast` \| `slow` | The Vitest project's name |
| `include` | string[] | `fast`: `FAST_TEST_GLOBS`. `slow`: `TEST_INCLUDE_GLOBS` |
| `exclude` | string[] | `fast`: `TEST_EXCLUDE_GLOBS`. `slow`: `TEST_EXCLUDE_GLOBS` and `FAST_TEST_GLOBS` |
| `globalSetup` | string[] | `fast`: none. `slow`: `packages/web/test/helpers/site.ts` |

**Rules**

- Every test file the check lists (`listFiles(root).testFiles`) is in exactly one set, and the
  sets hold no other file. The **full set** is both; the **fast set** is `fast`.
- No `fast` file's runtime import closure reaches a browser, Lighthouse, Vite, the site build or
  the page-test helpers (research.md, R14, the machine check).
- The check's own file selection never reads `FAST_TEST_GLOBS`.

### Check (of a local full run)

One step of the local full run ([contracts/local-verify.md](contracts/local-verify.md#checks)).

| Field | Type | Notes |
|-------|------|-------|
| `name` | `typecheck` \| `traceability` \| `content` \| `tokens` \| `design` \| `test` \| `engines` | In this order |
| `command` | string | As run, e.g. `npm run traceability`. `test` runs `npm test` on listed files with the JSON reporter added |
| `status` | `pass` \| `fail` | `pass` exactly when the command exits 0 and, for `test`, the full-set rule below holds |
| `exitCode` | integer \| null | null when it couldn't be started |
| `durationMs` | integer | |
| `detail` | string \| null | Why it failed when the exit code doesn't say, e.g. `ran 140 of 152 test files` |

**Rules**

- The commands are those of the pull-request workflow, without the site check and with
  `npm run test:fast` replaced by `npm test` (TRACE-031, TRACE-032). `engines` is the run's own.
- `test` passes only when Vitest's report holds every test file it was asked to run and reports
  success (TRACE-032).
- The run stops at the first check that fails (TRACE-040).

### LocalRunResult

The result of one local full run, kept at
`<git common dir>/local-verify/<sha>.json` (TRACE-037, research.md R17). The newest run on a commit
replaces the file.

| Field | Type | Notes |
|-------|------|-------|
| `version` | `1` | The file's format |
| `sha` | string | The full commit SHA the run started and ended on |
| `branch` | string \| null | The branch checked out, null when HEAD is detached |
| `startedAt`, `finishedAt` | string | ISO 8601 times, for the owner. Never sent anywhere |
| `clean` | `{ atStart: true, atEnd: boolean, changed: string[] }` | A run starts only on a clean tree (TRACE-032). `changed` lists what the checks left behind |
| `checks` | Check[] | In run order |
| `tests` | `{ files: integer, expectedFiles: integer, passed: integer, failed: integer, skipped: integer }` | From Vitest's JSON report. Zeros when `test` couldn't run |
| `node` | string | `process.versions.node`, e.g. `26.1.0` |
| `os` | string | `os.type() os.release() process.arch`, e.g. `Darwin 25.1.0 arm64` |
| `result` | `pass` \| `fail` | `pass` exactly when every check passed and `clean.atEnd` is true |

**Validation rules**

- A result exists for a commit only after a run that started on a clean tree at that commit. A
  refused run (dirty tree, missing prerequisite) writes nothing.
- `signoff` accepts only a result whose `sha` is HEAD, whose `version` it knows, and whose
  `result` is `pass`. Anything else is treated as no passing run (TRACE-033, TRACE-036).

### SignOff

The `local-verify` commit status that `signoff` creates on the host (TRACE-033 to TRACE-036, research.md
R18).

| Field | Value |
|-------|-------|
| commit | the result's `sha` |
| `state` | `success`. `signoff` creates no other state |
| `context` | `local-verify`. The ruleset doesn't require it (TRACE-035) |
| `description` | `<tests.passed> tests in <tests.files> files passed; Node <node>; <os>`, at most 140 characters (the OS part is shortened to fit) |
| `target_url` | none |
| creator | the owner's own GitHub login, through `gh` |

### States of a commit

```text
                      npm run verify:feature
 a commit ─────────────────────────────────┬──▶ result: fail ──▶ fix it in a new commit
 (clean tree,                               │
  prerequisites present)                    └──▶ result: pass
                                                    │ npm run signoff
                                                    ├─ commit not on the host ─▶ push its branch, then post
                                                    ├─ host unreachable, push refused or gh fails ─▶ nothing recorded
                                                    └──▶ signed off: local-verify success on that commit
                                                            │ the pull request merges on its own
                                                            │ checks, signed off or not (TRACE-035)

 A new commit, an amended or rebased commit, or a merge of main has no result and no
 sign-off of its own, and starts again at the top (TRACE-034).
```

- A dirty working copy or a missing prerequisite refuses the run and leaves the state as it was.
- Another run on the same commit replaces its result, so a later failure takes back a pass
  that wasn't signed off yet. A status already posted stays on the host: the pull request's head
  still passed the full run once, on that exact commit.
