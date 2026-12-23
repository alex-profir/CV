describe('EX-001 group', () => {
  test('plain title', () => {});
  test(`for the ${shell} shell`, () => {});
  test(titleOf('x'), { tags: ['EX-002'] }, () => {});
  test.skip('EX-003 skipped', () => {});
  it.todo('EX-004 todo');
  test.skipIf(true)('EX-005 skipIf', () => {});
  test.weird('EX-006 unrecognized', () => {});
});
describe.skip('EX-007 skipped group', () => {
  test('inside a skipped group EX-008', () => {});
});
test("it's EX-009", () => {});
