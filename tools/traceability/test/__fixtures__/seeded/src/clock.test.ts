// Seeded test file for the traceability check. Each case is noted in a comment.
import { describe, expect, test } from 'vitest';

// A comment naming EX-003 doesn't count (TRACE-011).

// A group title covers the test nested two levels below it (TRACE-010).
describe('ticks EX-005', () => {
  describe('every second', () => {
    test('advances', () => {});
  });
});

// A title and a tag both count. The assertion string doesn't (TRACE-011).
test('shows the time EX-001', { tags: ['EX-006'] }, () => {
  expect('EX-003').toBeTruthy();
});

// A skipped test doesn't count (TRACE-012).
test.skip('shows seconds EX-004', () => {});

// A runtime-conditional skip still counts (TRACE-012).
test.skipIf(process.env.CI)('twin TWIN-001', () => {});
test('shared TWIN-002', () => {});

// A removed requirement (TRACE-017).
test('old behavior EX-002', () => {});

// A requirement the spec doesn't define (TRACE-016).
test('undefined EX-009', () => {});

// A prefix no spec has. One of the specs here can't be read, so it may be that
// one's and isn't reported (TRACE-016).
test('missing spec MISSING-001', () => {});

// Not an ID, in a title and in a tag: too few digits, and letters after them (TRACE-018).
test('short EX-1', () => {});
test('tagged', { tags: ['EX-005b'] }, () => {});

// A malformed ID doesn't stop the valid one next to it from counting (TRACE-010, TRACE-018).
test('time zone EX-01 EX-007', () => {});

// A reference to a planned requirement is valid (TRACE-019).
test('alarm EX-013', () => {});

// A placeholder doesn't count, and its undefined ID is still reported (TRACE-012, TRACE-016).
test.todo('later EX-011');

// A group with no tests covers nothing (TRACE-010).
describe('date EX-003', () => {});
