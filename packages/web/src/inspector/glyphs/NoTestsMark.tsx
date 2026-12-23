// The mark before "No test covers this yet.": a dashed ring (the inspector design).
// Original.
export function NoTestsMark() {
  return (
    <svg className="no-tests-glyph" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="5.5" strokeDasharray="2 2" />
    </svg>
  );
}
