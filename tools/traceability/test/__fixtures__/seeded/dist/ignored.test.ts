// Never read: dist/ is excluded (TRACE-014). A malformed ID and a syntax error would otherwise be reported.
test('ignored EX-1', () => {
  foo(;
});
