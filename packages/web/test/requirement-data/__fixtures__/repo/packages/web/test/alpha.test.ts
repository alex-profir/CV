import { describe, test } from 'vitest';

test('second in this file ALPHA-001', () => {});

describe('ALPHA-004 group', () => {
  test('inherits the group', () => {});
});

test.skip('skipped ALPHA-002', () => {});
test.todo('placeholder ALPHA-002');

test('first in this file covers ALPHA-001 for the ${shell}', () => {});
