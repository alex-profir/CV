# Seeded example
prefix: EX
code: src

<!--
  Sample spec for the traceability check's seeded project. Each case is noted in an HTML comment
  like this one, which the check ignores.
-->

EX-003 is mentioned here, which defines nothing (TRACE-004).

## Clock

<!-- Active, covered by a test title. -->
### EX-001 The time
The clock MUST show the time.

<!-- Removed, so it needs no coverage. A test and a data-req still reference it. -->
### EX-002 (removed)

<!-- Active and uncovered: only an empty group, a comment, an assertion and an unreadable file mention it. -->
### EX-003 The date
The clock MUST show the date.

<!-- Active, but only a skipped test references it. -->
### EX-004 Seconds
The clock MUST show seconds.

<!-- Active, covered through a group title by a test nested two levels deep. -->
### EX-005 Ticking
The clock MUST tick.

<!-- Defined twice, both active: a duplicate. Covered through a tag. -->
### EX-006 24-hour time
The clock MUST use 24-hour time.

### EX-006 24-hour time, again

<!-- One removed and one active definition: a duplicate. Covered by a test that also carries a malformed ID. -->
### EX-007 (removed)

### EX-007 The time zone
The clock MUST show the time zone.

<!-- Malformed IDs: the prefix, a hyphen and exactly three digits are required (TRACE-006). -->
### EX-1 Too few digits

### EX-0001 Too many digits

### ex-008 Lower case

<!--
### EX-010 Inside an HTML comment, so not a definition
-->

```text
### EX-010 Inside a fenced code block, so not a definition
```

<!-- Planned, so it needs no test, and one names it already (TRACE-002, TRACE-019). -->
### EX-013 An alarm · planned → GH-2

<!-- Planned, by work whose plan is done (TRACE-002). -->
### EX-014 A stopwatch · planned → GH-1
