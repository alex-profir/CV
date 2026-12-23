// Seeded UI source for the traceability check. Each case is noted in a comment.
export function Clock({ ids }: { ids: string }) {
  return (
    <main>
      {/* Two valid IDs in one attribute, each checked on its own (TRACE-013). */}
      <time data-req="EX-001 EX-006">12:00</time>
      {/* A removed requirement (TRACE-017). */}
      <p data-req="EX-002">old</p>
      {/* No prefix (TRACE-018). */}
      <p data-req="005">tick</p>
      {/* A prefix no spec has, while one of them can't be read (TRACE-016). */}
      <p data-req="MISSING-002">missing</p>
      {/* An empty value (TRACE-018). */}
      <p data-req="">empty</p>
      {/* A computed value can't be checked statically, so it's skipped. */}
      <p data-req={ids}>computed</p>
    </main>
  );
}

// An object property naming a requirement the spec doesn't define (TRACE-016).
export const props = { 'data-req': 'EX-012' };
