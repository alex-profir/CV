// A CV section: a region named by its h2 (PAGE-024, PAGE-025), with the design's
// decorative number before the heading, hidden from screen readers and
// numbered by the sections shown.
import type { ReactNode } from 'react';

export function Section({ id, number, heading, children }: { id: string; number: number; heading: string; children: ReactNode }) {
  const headingId = `section-${id}`;
  return (
    <section
      aria-labelledby={headingId}
      data-req="PAGE-002 PAGE-003 PAGE-004 PAGE-007 PAGE-022 PAGE-024 PAGE-026"
    >
      <div className="section-head">
        <p className="section-number" aria-hidden="true">
          {String(number).padStart(2, '0')}
        </p>
        <h2 id={headingId}>{heading}</h2>
      </div>
      <div className="section-body">{children}</div>
    </section>
  );
}
