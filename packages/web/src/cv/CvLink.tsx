// A link to an address from the CV document (PAGE-012, PAGE-013, PAGE-029). It
// never opens a new window.
import type { ReactNode } from 'react';

// An address as a link's text: without its scheme, as the website, the
// profiles and an entry's lone address show it.
export { withoutScheme } from '../format/url.ts';

export function CvLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} className={className} data-req="PAGE-012 PAGE-013 PAGE-029">
      {children}
    </a>
  );
}
