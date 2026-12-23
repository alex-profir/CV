# Requirement traceability
prefix: TRACE
code: tools/traceability, tools/local-verify, vitest.config.ts, .github

The check that every requirement has a test that names it, and the runs around it: what every pull
request must pass before it merges, what the owner runs on their own machine, and the sign-off.

**Shells**: neither. It is not a UI feature, and nothing changes for visitors.

**Offline**: the check and every local run work fully offline. Only signing off needs the network,
because it records the sign-off on the repository's host (TRACE-036).

## Finding requirements

### TRACE-001 Every spec is read
The check MUST examine every spec in the project's `specs/` folder, one file per area,
`specs/<area>.md`, and read its prefix from its `prefix:` line. An area's name is lower-case letters,
digits and hyphens. The check MUST report a problem for any other Markdown file there, except
`README.md` and names that start with `_`, which are not specs.

### TRACE-002 Only active requirements need a test
The check MUST require test coverage only for active requirements: those neither removed
(TRACE-005) nor planned. A planned requirement isn't built yet, and its heading ends in
`· planned → KEY`, where `KEY` names the work that will build it, or in `· planned` alone. It MUST
NOT need a test or count as active.

The check MUST report a problem for a requirement still marked planned by finished work: the plan of
the mark's `KEY`, `work/<key>/plan.md`, has `status: done`.

### TRACE-003 A valid prefix for each spec
The check MUST report a problem for any spec whose `prefix:` line is missing, whose prefix is not 2
to 10 capital letters or digits starting with a letter, or whose prefix another spec uses too.

### TRACE-004 Requirements come from headings
The check MUST take a spec's requirements only from its headings of the form
`### PREFIX-NNN Title`, where `PREFIX` is the spec's prefix and `NNN` is exactly three digits. An ID
mentioned anywhere else in the spec, in a comment or a code block included, MUST NOT count as a
definition. The check MUST report a problem for a heading of another level that starts with one of
the spec's IDs.

### TRACE-005 Removed requirements
The check MUST treat a requirement as removed when its heading has `(removed)` in place of a title,
as in `### PREFIX-NNN (removed)`. Removed requirements MUST NOT need test coverage.

### TRACE-006 Malformed IDs in a spec
The check MUST report a problem for any requirement heading whose ID is not the spec's prefix, a
hyphen and exactly three digits, such as `TRACE-1` or `trace-001` in this spec.

### TRACE-007 IDs defined twice
The check MUST report a problem when one spec defines the same ID more than once, whether each
heading is active, planned or removed, and MUST name every line where it is defined.

### TRACE-008 Specs without requirements
The check MUST report a problem for a spec that defines no requirements at all.

## Finding references

### TRACE-009 The form of an ID
A requirement's ID MUST be its spec's prefix, a hyphen and three digits, and MUST be complete on its
own, with no spec or feature named beside it. For example, `TERM-056` is a requirement of
`specs/terminal.md`.

### TRACE-010 IDs in test and group names
The check MUST find IDs in the names and tags of the project's automated tests and of the groups
that contain them. A test is covered by every ID on its own name or tags and on those of every group
it belongs to. A test with several IDs MUST count toward each of them, and when one of them is
invalid, the valid ones MUST still count. A group that contains no tests covers nothing.

### TRACE-011 IDs elsewhere in a test file
An ID that appears in a test file anywhere other than the name or tags of a test or group, such as
in a comment, MUST NOT count as coverage.

### TRACE-012 Skipped tests don't count
A test marked in the code as skipped, disabled or a placeholder, either itself or through a group it
belongs to, MUST NOT count as coverage. When only such tests reference a requirement, the check MUST
report it as uncovered and say so. Their references MUST still be checked under TRACE-016 to
TRACE-018. A test skipped only by a condition checked while the tests run, such as "skip on this
platform", MUST count.

### TRACE-013 References in data-req attributes
The check MUST read every `data-req` attribute in the project's UI source. When an attribute lists
several IDs separated by spaces, each ID MUST be checked on its own. Only values written literally
MUST be checked: one computed when the site runs is not, and one that an element passes on to
another is checked where it is written.

### TRACE-014 Only the project's own files
The check MUST examine only the project's own specs, tests and UI source, and its plans for
TRACE-002. Third-party code, generated files, and sample specs, tests and markup that exist only to
test the check itself MUST NOT be examined.

## Problems

### TRACE-015 Uncovered requirements
The check MUST report a problem for every active requirement that no test references.

### TRACE-016 References to unknown IDs
The check MUST report a problem for every reference, in a test, a group of tests or a `data-req`
attribute, to an ID that does not exist: either no spec has that prefix, or that spec does not
define the requirement.

### TRACE-017 References to removed requirements
The check MUST report a problem for every reference, in a test, a group of tests or a `data-req`
attribute, to a removed requirement.

### TRACE-018 Malformed references
The check MUST report a problem when the name or a tag of a test or group contains a reference that
is not a well-formed ID (TRACE-009), and when a value in a `data-req` attribute is not one. In a
name or tag, a reference is a run of letters, digits, `-` and `_` that either:

- has the form of an ID: a capital letter, 1 to 9 more capital letters or digits, a hyphen and three
  digits;
- or starts, in any letter case, with a spec's prefix, a hyphen and a digit, such as `trace-001` or
  `TRACE-1`.

The two exceptions are the prefixes `SHA`, as in `SHA-256`, and `GH`, a ticket's key: those names MUST
NOT count as references. Any other name of that form counts, and one whose prefix no spec has is
reported under TRACE-016. In a `data-req` attribute, every value is a reference.

### TRACE-019 References to planned requirements
A reference to a planned requirement, in a test, a group of tests or a `data-req` attribute, MUST be
accepted as valid.

### TRACE-029 Files that can't be read
The check MUST report a problem, naming the file, for every file it needs but cannot read, such as a
test file it cannot parse. It MUST NOT skip the file and carry on as if it were absent.

### TRACE-020 Any problem fails the check
The check MUST fail when it reports at least one problem, and pass otherwise.

## Report

### TRACE-021 Every problem in one run
The check MUST report every problem it finds in a single run, not stop at the first one.

### TRACE-022 What each problem states
Each problem MUST state its type, the ID or malformed text involved, and the file and line where it
was found. For an uncovered requirement, the location is where the requirement is defined in its
spec.

The types are `uncovered`, `unknown-reference`, `removed-reference`, `malformed`, `duplicate-id`,
`bad-prefix` (TRACE-003), `no-requirements`, `stale-plan` (TRACE-002) and `unreadable-file`.

### TRACE-023 A summary ends every run
Every run MUST end with a summary giving the number of specs checked, active requirements checked,
planned requirements, requirements covered, and problems of each type. A passing run MUST say how
many requirements were checked and that all are covered, such as
`PASS: all 640 active requirements in 12 specs are covered.` When there are no specs, or no `specs/`
folder at all, the summary MUST say so, and invalid references MUST still be reported.

### TRACE-024 The same report every time
Two runs over the same files MUST produce the same report, with problems listed in the same order.

## Running

### TRACE-025 A failing check blocks the merge
The check MUST run on every pull request. When it fails, the pull request MUST NOT be mergeable by
anyone, including the owner. The main branch MUST accept changes only through pull requests, merged
by squashing.

### TRACE-026 One command, the same result locally
The owner MUST be able to run the check locally with one command. Over the same files, it MUST give
the same result and the same report as the pull-request run.

### TRACE-027 No network requests
The check MUST make no network requests.

### TRACE-028 The check covers its own spec
The check MUST apply to this spec like any other: its own requirements need covering tests.

### TRACE-042 Done in under 10 seconds
The check MUST finish in under 10 seconds on the owner's machine for a project with up to 50 specs
and 2,000 tests.

## The pull-request run, the local run and the sign-off

### TRACE-030 Fast and full test sets
The project's tests MUST be divided by what they need: the fast set, the tests that need neither a
browser nor a build of the site, and the full set, every test. Every test MUST be in the full set.
This check MUST read every test, in either set (TRACE-010).

### TRACE-031 What a pull request runs
Every pull request MUST run type checking, the fast set, this check, the design check, the content
check (CONTENT-033), the token check (TOKENS-039) and the site's checks on the built site
(PAGE-048), and no test outside the fast set. The design check, `npm run design-check`, enforces the
design gate of `docs/rules.md`. It MUST run in the `traceability` job, and as the check `design` of
a local run.

### TRACE-032 A new feature's local run
The owner MUST be able to run a new feature's local run, the local full run, with one command: every
check of TRACE-031 but the site's, and every test but the site check's own. It MUST refuse to start,
naming the files, when the working copy holds any change or untracked file that isn't in the current
commit, so it runs exactly that commit. When something it needs isn't installed, it MUST say what
and how to install it, and run nothing. It MUST need no network connection.

### TRACE-033 Signing off a passing run
When every check of a feature's local run passes, the owner MUST be able to sign off its commit: a
passing check named `local-verify`, recorded on that commit, naming the number of tests passed, the
runtime's version and the operating system. When a check fails, the run MUST name it, and no passing
sign-off may be recorded for that commit.

### TRACE-034 Only the owner signs off
A sign-off MUST be recorded only by signing off after a passing local run, with the owner's own
credentials, and never by the pull requests' checks. Signing off a commit whose last local full run
failed, or that never had one, MUST be refused, naming the commit. A sign-off MUST belong to the one
commit that run ended on. Later commits MUST NOT need another one.

### TRACE-035 Passing checks are what merges
A pull request MUST NOT be mergeable by anyone, the owner included, until every check of TRACE-031
passes, as TRACE-025 sets for this check. No sign-off MUST be required, and its branch need not be
up to date with the main branch.

### TRACE-036 Signing off runs no test again
Signing off MUST NOT run the tests again when a local full run already passed on that commit. When
the commit isn't on the repository's host yet, signing off MUST push its branch first. When it can't
reach the host or push, it MUST say so and record nothing.

### TRACE-037 Results stay on the owner's machine
A local full run's result MUST stay on the owner's machine, outside the project's tracked files,
until it is signed off. Nothing of it may be committed.

### TRACE-043 Time limits for pull-request checks
Every pull request's checks MUST finish within 6 minutes of starting, on the hosting service's
standard runners, except the `site` job, which MUST finish within 20 minutes.

## Speed first

### TRACE-038 A quick run of what changed
The owner MUST be able to run, with one command and on any working copy, the quick checks (type
checking, this check, the content, token and design checks) and the tests of the areas the branch's
changes touch. A change no area names MUST take every test but the site check's own. Nothing can be
signed off from this run.

### TRACE-039 Rerunning only what is left
After a failed run, the owner MUST be able to take only the tests that failed or never ran, and the
test files that changed since. When this completes a feature's run, the commit it ended on MUST be
able to be signed off, without running again what passed.

### TRACE-040 Stopping at the first failure
A local run MUST stop at the first failing check, and its test check at the first failing test.

### TRACE-041 (removed)
